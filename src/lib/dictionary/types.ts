import type { AllergenId } from "@/lib/schema";
import type { Locale } from "@/i18n/locales";

/**
 * Offline food dictionary: bundled with the app, no AI and no network.
 *
 * Names are written per language in one string: "en|ro|es|it|fr|de|pt", each slot holding
 * "/"-separated variants. The first variant of a slot is how the app displays the word in that
 * language; every variant of every slot is matched when looking up menu text.
 */

/** Order of the language slots in ingredient name strings. */
export const NAME_LANGS = ["en", "ro", "es", "it", "fr", "de", "pt"] as const;
export type NameLang = (typeof NAME_LANGS)[number];

/** What an ingredient is, for dietary claims (vegetarian = no meat/fish/seafood/gelatin, vegan = plant only). */
export type IngredientCategory = "plant" | "dairy" | "egg" | "honey" | "meat" | "fish" | "seafood";

export type Ingredient = {
  id: string;
  cat: IngredientCategory;
  allergens: AllergenId[];
  /** Spicy ingredient (chilli, piri-piri…) */
  hot?: boolean;
  names: Record<NameLang, string[]>;
};

/** Where a dish comes from; also the menu's likely source language. */
export type CuisineId = "es" | "it" | "fr" | "de" | "pt" | "gr" | "ro";

export type DishEntry = {
  id: string;
  cuisine: CuisineId;
  /** How the dish appears on menus (original language, plus common spellings / Greek script) */
  names: string[];
  /** Typical ingredient ids; allergens and dietary flags are derived from these */
  ingredients: string[];
  /** Allergens not covered by the ingredient list (e.g. a sauce that usually contains mustard) */
  extraAllergens?: AllergenId[];
  spice?: "mild" | "medium" | "hot";
  /** Regional signature that locals order */
  local?: boolean;
  /** Recipe differs a lot between restaurants: no dietary claims, show a precaution */
  varies?: boolean;
  /** [name, one-line description] per interface language */
  t: Record<Locale, [string, string]>;
};

/** Builds an ingredient from "en|ro|es|it|fr|de|pt" names. */
export function ing(id: string, cat: IngredientCategory, allergens: AllergenId[], names: string, hot = false): Ingredient {
  const slots = names.split("|");
  if (slots.length !== NAME_LANGS.length) throw new Error(`dictionary: ingredient ${id} needs ${NAME_LANGS.length} name slots`);
  const out = {} as Record<NameLang, string[]>;
  NAME_LANGS.forEach((l, i) => {
    out[l] = slots[i]
      .split("/")
      .map((s) => s.trim())
      .filter(Boolean);
  });
  return { id, cat, allergens, names: out, ...(hot ? { hot } : {}) };
}

type DishOpts = Pick<DishEntry, "extraAllergens" | "spice" | "local" | "varies">;

/** Builds a dish: names "a/b/c", ingredient ids "x,y,z", then [name, description] in en, ro, es, it, fr, de. */
export function dish(
  cuisine: CuisineId,
  id: string,
  names: string,
  ingredients: string,
  opts: DishOpts,
  en: [string, string],
  ro: [string, string],
  es: [string, string],
  it: [string, string],
  fr: [string, string],
  de: [string, string],
): DishEntry {
  return {
    id,
    cuisine,
    names: names
      .split("/")
      .map((s) => s.trim())
      .filter(Boolean),
    ingredients: ingredients
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    ...opts,
    t: { en, ro, es, it, fr, de },
  };
}
