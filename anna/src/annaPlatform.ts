/**
 * Anna host integration: connects to the dashboard SDK and plugs Anna's services into the
 * shared app through configurePlatform():
 *   - menu analysis → anna.llm.complete (photo sent as an image block, JSON reply validated)
 *   - storage       → anna.storage (the iframe has no same-origin access, so no localStorage)
 *   - camera        → anna.mobile.camera_capture in the Anna mobile app, browser picker elsewhere
 */
import { configurePlatform, DecodeFailure, type DecodeArgs, type KeyValueStore } from "@/lib/platform";
import { STORAGE_KEYS } from "@/lib/storage";
import { SYSTEM_PROMPT, userText, type ImageMediaType } from "@/lib/ai/shared";
import { menuJsonSchemaText, parseMenuReply } from "@/lib/ai/parse";
import { enforceAllergenCertainty } from "@/lib/ai/certainty";
import { compressDataUrl } from "./image";
import type { MenuResult } from "@/lib/schema";
import type { ErrorCode } from "@/lib/errors";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnnaRuntime = any;

/** Served by the Anna host (and by `anna-app dev`); part of the host contract. */
const SDK_URL = "/static/anna-apps/_sdk/latest/index.js";

const LLM_TIMEOUT_MS = 180_000;
const MAX_OUTPUT_TOKENS = 12_000;

/**
 * Model for photo scans. Measured in the Anna harness (anna/src/selftest.ts) on the same menus:
 *   google/gemini-3-flash-preview  ~4 Energy (3 dishes) · ~12 Energy (15 dishes)
 *   qwen3.8-flash                  ~0.6 Energy (3 dishes) · ~1.5 Energy (15 dishes), same allergen results
 * so the light model keeps a scan inside Anna's Tier 1 baseline (≤ 5 Energy per task).
 * VITE_SCAN_MODEL overrides it for comparisons in the harness.
 */
const SCAN_MODEL: string = import.meta.env.VITE_SCAN_MODEL || "qwen3.8-flash";

/**
 * Energy of one photo scan, shown before scanning (Anna publishing standards: upfront estimate for
 * every action that consumes Energy). Rounded up from the measurements above; each scan's actual
 * cost, as reported by the host, is shown on its results.
 */
export const SCAN_ENERGY_ESTIMATE = 2;

/**
 * If the light model ever leaves Anna's catalog, scans use this one instead (measured cost: about
 * 3x qwen3.8-flash), with its own upfront estimate, rather than failing or silently costing more.
 */
const FALLBACK_MODEL = "google/gemini-3.1-flash-lite-preview";
const FALLBACK_ENERGY_ESTIMATE = 6;

/** The scan model to use and its estimate, from the host's model catalog. */
async function pickScanModel(anna: AnnaRuntime): Promise<{ model: string; estimate: number }> {
  try {
    const { models } = await anna.llm.catalog({ serviceType: "text" });
    const names = new Set<string>((models ?? []).map((m: { modelName?: string }) => m.modelName));
    if (!names.size || names.has(SCAN_MODEL)) return { model: SCAN_MODEL, estimate: SCAN_ENERGY_ESTIMATE };
    if (names.has(FALLBACK_MODEL)) return { model: FALLBACK_MODEL, estimate: FALLBACK_ENERGY_ESTIMATE };
  } catch {
    /* catalog unavailable: keep the measured default */
  }
  return { model: SCAN_MODEL, estimate: SCAN_ENERGY_ESTIMATE };
}

export async function connectAnna(): Promise<AnnaRuntime | null> {
  try {
    const mod = await import(/* @vite-ignore */ SDK_URL);
    return await mod.AnnaAppRuntime.connect();
  } catch {
    return null; // plain `vite` preview outside Anna
  }
}

/** Loads the saved values once, then serves reads from memory and writes through to anna.storage. */
async function createAnnaKv(anna: AnnaRuntime): Promise<KeyValueStore> {
  const cache = new Map<string, string>();
  await Promise.all(
    STORAGE_KEYS.map(async (key) => {
      try {
        const res = await anna.storage.get({ key });
        if (typeof res?.value === "string") cache.set(key, res.value);
      } catch {
        /* missing key or storage unavailable: start empty */
      }
    }),
  );
  return {
    get: (key) => cache.get(key) ?? null,
    set: (key, value) => {
      cache.set(key, value);
      Promise.resolve(anna.storage.set({ key, value })).catch(() => {
        /* best effort: the value stays in memory for this session */
      });
    },
  };
}

const JSON_INSTRUCTIONS = (schema: string) =>
  [
    "Reply with ONE JSON object and nothing else: no markdown fences, no commentary.",
    "It must follow this JSON Schema exactly (all keys present; use null or [] where nothing applies):",
    schema,
  ].join("\n");

function errorCodeFor(err: unknown): ErrorCode {
  const e = err as { code?: unknown; message?: unknown };
  const text = `${String(e?.code ?? "")} ${String(e?.message ?? "")}`.toLowerCase();
  if (/quota|rate|limit|429|insufficient|credit|balance/.test(text)) return "rate_limit";
  if (/content.?filter|safety|policy|refus/.test(text)) return "refusal";
  if (/too.?large|payload|size/.test(text)) return "image_rejected";
  return "unavailable";
}

/** MCP-style message shapes; hosts differ, so we try the common one first and fall back once. */
function imageMessages(data: string, mimeType: ImageMediaType, text: string, shape: "separate" | "array") {
  const image = { type: "image", data, mimeType };
  const prompt = { type: "text", text };
  return shape === "separate"
    ? [
        { role: "user", content: image },
        { role: "user", content: prompt },
      ]
    : [{ role: "user", content: [image, prompt] }];
}

function createAnnaDecoder(anna: AnnaRuntime, scanModel: string) {
  let shape: "separate" | "array" = "separate";
  const schema = menuJsonSchemaText();

  return async function decode({ image, language, allergies, customAllergies, signal }: DecodeArgs): Promise<MenuResult> {
    // Energy the host reports for every call of this scan (retries included), shown on the result
    let energy = 0;
    let energyKnown = false;
    const complete = async (messages: unknown[]) => {
      const reply = await anna.llm.complete(
        { systemPrompt: SYSTEM_PROMPT, messages, maxTokens: MAX_OUTPUT_TOKENS, temperature: 0.2, modelPreferences: { hints: [{ name: scanModel }] } },
        { timeoutMs: LLM_TIMEOUT_MS },
      );
      const used = Number(reply?._meta?.quotaConsumed);
      if (Number.isFinite(used)) {
        energy += used;
        energyKnown = true;
      }
      return reply;
    };

    const comma = image.indexOf(",");
    const mimeType = (image.slice(5, image.indexOf(";")) || "image/jpeg") as ImageMediaType;
    const data = image.slice(comma + 1);
    const prompt = `${userText({ mediaType: mimeType, data, language, allergies, customAllergies })}\n\n${JSON_INSTRUCTIONS(schema)}`;

    let messages = imageMessages(data, mimeType, prompt, shape);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let reply: any;
    try {
      reply = await complete(messages);
    } catch (err) {
      // An "invalid params" style error usually means the host wants the other message shape
      const text = String((err as { message?: unknown })?.message ?? "").toLowerCase();
      if (/invalid|schema|content|param|unsupported/.test(text) && !/quota|limit|rate/.test(text)) {
        shape = shape === "separate" ? "array" : "separate";
        messages = imageMessages(data, mimeType, prompt, shape);
        try {
          reply = await complete(messages);
        } catch (err2) {
          throw new DecodeFailure(errorCodeFor(err2));
        }
      } else {
        throw new DecodeFailure(errorCodeFor(err));
      }
    }
    if (signal.aborted) throw new DOMException("aborted", "AbortError");

    const stop = String(reply?.stopReason ?? "");
    if (stop === "contentFilter") throw new DecodeFailure("refusal");

    let text = String(reply?.content?.text ?? "");
    let menu = parseMenuReply(text);

    // One repair round if the JSON was cut off or malformed
    if (!menu && stop !== "maxTokens") {
      try {
        const fix = await complete([
          ...messages,
          { role: "assistant", content: { type: "text", text } },
          { role: "user", content: { type: "text", text: "That reply was not valid JSON for the schema. Send the complete JSON object again, and nothing else." } },
        ]);
        if (signal.aborted) throw new DOMException("aborted", "AbortError");
        text = String(fix?.content?.text ?? "");
        menu = parseMenuReply(text);
      } catch (err) {
        if ((err as Error).name === "AbortError") throw err;
      }
    }

    if (!menu) throw new DecodeFailure(stop === "maxTokens" ? "too_long" : "unparseable");
    if (!menu.is_menu || menu.sections.length === 0) throw new DecodeFailure("not_menu");
    return {
      ...enforceAllergenCertainty(menu),
      source: "ai",
      ...(energyKnown ? { energy_used: Math.round(energy * 10) / 10 } : {}),
    };
  };
}

/** Native camera in the Anna mobile app; throws on desktop so the UI falls back to the file picker. */
function createCameraCapture(anna: AnnaRuntime) {
  return async (): Promise<string | null> => {
    if (!anna.mobile?.camera_capture) throw new Error("unsupported");
    const shot = await anna.mobile.camera_capture({ camera: "back", quality: 0.85, max_bytes: 6_000_000 });
    if (!shot?.data_url) return null; // user cancelled
    return compressDataUrl(shot.data_url);
  };
}

/** Maps the dashboard language ("ro", "de-DE", "zh-CN"…) to one of ours, else English. */
export function localeFromAnna(anna: AnnaRuntime | null): string {
  const raw = String(anna?.locale ?? (typeof navigator !== "undefined" ? navigator.language : "en"));
  return raw.toLowerCase().split(/[-_]/)[0];
}

export async function installAnnaPlatform(anna: AnnaRuntime) {
  const [kv, scan] = await Promise.all([createAnnaKv(anna), pickScanModel(anna)]);
  configurePlatform({
    embedded: true,
    kv,
    decode: createAnnaDecoder(anna, scan.model),
    captureCamera: createCameraCapture(anna),
    aiCostEstimate: scan.estimate,
  });
  try {
    await anna.window?.set_title?.({ title: "Menu Decoder" });
  } catch {
    /* optional */
  }
}
