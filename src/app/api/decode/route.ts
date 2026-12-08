import { ALLERGEN_IDS, type AllergenId } from "@/lib/schema";
import type { ErrorCode } from "@/lib/errors";
import { DecodeError, type Decoder, type ImageMediaType } from "@/lib/ai/shared";
import { enforceAllergenCertainty } from "@/lib/ai/certainty";
import { decodeWithGemini } from "@/lib/ai/gemini";
import { decodeWithClaude } from "@/lib/ai/claude";
import { LOCALES } from "@/i18n/locales";

export const maxDuration = 120;

/** The client compresses photos to ~0.3–1 MB; anything far larger is not a phone photo of a menu. */
const MAX_IMAGE_CHARS = 12 * 1024 * 1024;
const TARGET_LANGUAGES: readonly string[] = LOCALES.map((l) => l.target);
const MAX_CUSTOM_ALLERGIES = 10;
const MAX_CUSTOM_LENGTH = 40;

/** Keep custom allergies short, printable and de-duplicated: they go into the prompt. */
function cleanCustomAllergies(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const clean = item.replace(/[^\p{L}\p{N} '\-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, MAX_CUSTOM_LENGTH);
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= MAX_CUSTOM_ALLERGIES) break;
  }
  return out;
}

/** Errors are returned as codes; the client shows them in the user's interface language. */
const fail = (error: ErrorCode, status: number) => Response.json({ error }, { status });

/**
 * Provider choice: AI_PROVIDER=gemini|claude forces one; otherwise Gemini is used when
 * GEMINI_API_KEY is set, else Claude (ANTHROPIC_API_KEY).
 */
function pickDecoder(): Decoder | null {
  const forced = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (forced === "gemini") return decodeWithGemini;
  if (forced === "claude") return decodeWithClaude;
  if (process.env.GEMINI_API_KEY?.trim()) return decodeWithGemini;
  if (process.env.ANTHROPIC_API_KEY?.trim()) return decodeWithClaude;
  return null;
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("bad_request", 400);
  }
  if (!body || typeof body !== "object") return fail("bad_request", 400);
  const { image, language, allergies, customAllergies } = body as Record<string, unknown>;

  if (typeof image !== "string" || image.length > MAX_IMAGE_CHARS) return fail("invalid_image", 400);
  const match = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(image);
  if (!match) return fail("invalid_image", 400);

  const target = typeof language === "string" && TARGET_LANGUAGES.includes(language) ? language : "English";
  const allergyList = Array.isArray(allergies)
    ? (allergies.filter((a) => (ALLERGEN_IDS as readonly unknown[]).includes(a)) as AllergenId[])
    : [];

  const decode = pickDecoder();
  if (!decode) return fail("auth", 500);

  try {
    const result = await decode({
      mediaType: match[1] as ImageMediaType,
      data: match[2],
      language: target,
      allergies: [...new Set(allergyList)],
      customAllergies: cleanCustomAllergies(customAllergies),
    });
    if (!result.is_menu) return fail("not_menu", 422);
    return Response.json({ result: enforceAllergenCertainty(result) });
  } catch (err) {
    if (err instanceof DecodeError) return fail(err.code, err.status);
    console.error(err);
    return fail("unknown", 500);
  }
}
