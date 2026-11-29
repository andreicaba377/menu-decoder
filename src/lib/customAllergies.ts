import type { Dish } from "./schema";

export const MAX_CUSTOM_ALLERGIES = 10;
export const MAX_CUSTOM_LENGTH = 40;

/** Lowercase, strip accents/diacritics, collapse spaces: "Căpșuni " → "capsuni". */
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** Same cleanup the API applies, so what the user sees is what gets sent. */
export const cleanAllergyInput = (s: string) =>
  s.replace(/[^\p{L}\p{N} '\-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, MAX_CUSTOM_LENGTH);

/**
 * Which of the user's custom allergies a dish hits: what the AI flagged, plus a direct text match
 * in the ingredients, names and description as a safety net (and for results scanned before
 * the allergy was added, e.g. history or the example menu).
 */
export function customHits(dish: Dish, custom: string[]): string[] {
  if (!custom.length) return [];
  const flagged = new Set((dish.custom_allergens ?? []).map(normalize));
  const text = normalize([dish.name_original, dish.name_translated, dish.description, ...dish.ingredients].join(" | "));
  return custom.filter((c) => {
    const n = normalize(c);
    return flagged.has(n) || (n.length >= 3 && text.includes(n));
  });
}
