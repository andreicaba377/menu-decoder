import { ApiError, FinishReason, GoogleGenAI, ThinkingLevel, createPartFromBase64 } from "@google/genai";
import { z } from "zod";
import { MenuSchema } from "@/lib/schema";
import { DecodeError, SYSTEM_PROMPT, userText, type Decoder, type DecodeInput } from "./shared";

/**
 * Models tried in order. On the free tier the newest models can sit in a queue for minutes,
 * so each attempt has a time limit and we fall through to the next model.
 * GEMINI_MODEL in .env.local is tried first when set.
 */
const FALLBACK_MODELS = ["gemini-3.5-flash", "gemini-3.1-flash-lite"];
const ATTEMPT_TIMEOUT_MS = 55_000;

const models = () => [...new Set([process.env.GEMINI_MODEL, ...FALLBACK_MODELS].filter(Boolean) as string[])];

// JSON Schema for Gemini's structured output (drop the $schema meta key it doesn't need)
const { $schema: _meta, ...MENU_JSON_SCHEMA } = z.toJSONSchema(MenuSchema) as Record<string, unknown>;
void _meta;

let client: GoogleGenAI | null = null;
const getClient = () => (client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }));

/** Errors worth retrying on another model (timeouts, missing/retired model, overload). */
const isRetryable = (err: unknown) =>
  (err instanceof Error && (err.name === "AbortError" || /abort|timed? ?out/i.test(err.message))) ||
  (err instanceof ApiError && (err.status === 404 || err.status === 429 || err.status >= 500));

async function callModel(model: string, input: DecodeInput) {
  return getClient().models.generateContent({
    model,
    contents: [{ role: "user", parts: [createPartFromBase64(input.data, input.mediaType), { text: userText(input) }] }],
    config: {
      systemInstruction: SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseJsonSchema: MENU_JSON_SCHEMA,
      maxOutputTokens: 32000,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      abortSignal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
    },
  });
}

export const decodeWithGemini: Decoder = async (input) => {
  let response: Awaited<ReturnType<typeof callModel>> | undefined;
  let lastError: unknown;

  for (const model of models()) {
    const started = Date.now();
    try {
      response = await callModel(model, input);
      console.log(`[gemini] ${model} answered in ${Date.now() - started}ms`);
      break;
    } catch (err) {
      lastError = err;
      console.warn(`[gemini] ${model} failed after ${Date.now() - started}ms:`, err instanceof Error ? err.message.slice(0, 160) : err);
      if (err instanceof ApiError && (err.status === 401 || err.status === 403 || /api key/i.test(err.message))) {
        throw new DecodeError("auth", 500);
      }
      if (!isRetryable(err)) break;
    }
  }

  if (!response) {
    if (lastError instanceof ApiError && lastError.status === 429) throw new DecodeError("rate_limit", 429);
    if (lastError instanceof ApiError && lastError.status === 400) throw new DecodeError("image_rejected", 400);
    throw new DecodeError("unavailable", 502);
  }

  if (response.promptFeedback?.blockReason) throw new DecodeError("refusal", 422);
  const finish = response.candidates?.[0]?.finishReason;
  if (finish === FinishReason.MAX_TOKENS) throw new DecodeError("too_long", 422);
  if (finish && finish !== FinishReason.STOP) throw new DecodeError("refusal", 422);

  let json: unknown;
  try {
    json = JSON.parse(response.text ?? "");
  } catch {
    throw new DecodeError("unparseable", 502);
  }
  const parsed = MenuSchema.safeParse(json);
  if (!parsed.success) {
    console.error("[gemini] schema mismatch", parsed.error.issues.slice(0, 5));
    throw new DecodeError("unparseable", 502);
  }
  return parsed.data;
};
