import type { AllergenId } from "./schema";

/** Icons only; names come from the active dictionary (t.allergenNames). */
export const ALLERGEN_EMOJI: Record<AllergenId, string> = {
  gluten: "🌾",
  crustaceans: "🦐",
  eggs: "🥚",
  fish: "🐟",
  peanuts: "🥜",
  soy: "🫘",
  milk: "🥛",
  nuts: "🌰",
  celery: "🥬",
  mustard: "🟡",
  sesame: "⚪",
  sulphites: "🍷",
  lupin: "🌼",
  molluscs: "🦑",
};
