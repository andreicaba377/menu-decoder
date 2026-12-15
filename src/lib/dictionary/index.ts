/**
 * Offline menu decoding: looks up dishes and ingredients in the bundled dictionary.
 * Pure functions, no AI, no network, so it costs the user no Anna Energy.
 *
 * Safety rules, same spirit as the AI path (src/lib/ai/certainty.ts):
 *  - a dish's allergens are the union of its typical ingredients and every ingredient word on its line;
 *  - a line we only partly understand is "partial": the allergens we found are shown, but it is never
 *    offered as "safe" and carries no dietary claim;
 *  - a line we don't understand, or a "surprise"/"dish of the day", is "unknown": no allergen claims.
 */
import type { AllergenId, Dish, MenuResult } from "@/lib/schema";
import type { Locale } from "@/i18n/locales";
import { INGREDIENTS } from "./ingredients";
import { DISHES_ES, DISHES_IT } from "./dishes-es-it";
import { DISHES_FR, DISHES_DE } from "./dishes-fr-de";
import { DISHES_PT, DISHES_GR, DISHES_RO } from "./dishes-pt-gr-ro";
import { CUISINES, SECTIONS, TRACES_PHRASES, UNKNOWN_DISH_PHRASES } from "./terms";
import { NAME_LANGS, type CuisineId, type DishEntry, type Ingredient } from "./types";

export type { CuisineId, DishEntry, Ingredient } from "./types";

export const DISHES: DishEntry[] = [...DISHES_ES, ...DISHES_IT, ...DISHES_FR, ...DISHES_DE, ...DISHES_PT, ...DISHES_GR, ...DISHES_RO];
export { INGREDIENTS };

const ING_BY_ID = new Map(INGREDIENTS.map((i) => [i.id, i]));

/** Lowercase, no accents or apostrophes, punctuation as spaces: "Crème brûlée" → "creme brulee". */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/['’`´]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const tokens = (s: string) => (s ? s.split(" ") : []);

// ---------- phrase index (greedy longest match over words) ----------

type Ref = { kind: "dish"; dish: DishEntry } | { kind: "ing"; ing: Ingredient };
type Phrase = { words: string[]; ref: Ref };

const phraseIndex = new Map<string, Phrase[]>();
/** Single German words long enough to be found inside compounds ("Rindfleischsuppe"). */
const compoundHeads: { word: string; ref: Ref }[] = [];

function addPhrase(text: string, ref: Ref) {
  const words = tokens(norm(text));
  if (!words.length) return;
  const list = phraseIndex.get(words[0]) ?? [];
  list.push({ words, ref });
  phraseIndex.set(words[0], list);
}

for (const d of DISHES) for (const n of d.names) addPhrase(n, { kind: "dish", dish: d });
for (const i of INGREDIENTS) {
  for (const l of NAME_LANGS) for (const n of i.names[l]) addPhrase(n, { kind: "ing", ing: i });
  for (const n of i.names.de) {
    const w = norm(n);
    if (w.length >= 5 && !w.includes(" ")) compoundHeads.push({ word: w, ref: { kind: "ing", ing: i } });
  }
}
// Longest phrases first so "pomme de terre" wins over "pomme"
for (const list of phraseIndex.values()) list.sort((a, b) => b.words.length - a.words.length);

/** Same word, or a simple plural of it (s / es) for words of 4+ letters. */
const wordMatches = (word: string, name: string) =>
  word === name || (name.length >= 4 && (word === name + "s" || word === name + "es"));

function phraseAt(words: string[], i: number): Phrase | undefined {
  const exact = phraseIndex.get(words[i]) ?? [];
  // A plural first word ("gambas" for "gamba") is found by trimming the ending
  const singular = [words[i].replace(/es$/, ""), words[i].replace(/s$/, "")]
    .filter((w) => w !== words[i] && w.length >= 4)
    .flatMap((w) => phraseIndex.get(w) ?? []);
  for (const p of [...exact, ...singular].sort((a, b) => b.words.length - a.words.length)) {
    if (i + p.words.length > words.length) continue;
    if (p.words.every((w, k) => wordMatches(words[i + k], w))) return p;
  }
  return undefined;
}

function scan(text: string): Ref[] {
  const words = tokens(norm(text));
  const refs: Ref[] = [];
  for (let i = 0; i < words.length; ) {
    const p = phraseAt(words, i);
    if (p) {
      refs.push(p.ref);
      i += p.words.length;
      continue;
    }
    if (words[i].length >= 8) {
      const head = compoundHeads.find((h) => words[i].includes(h.word));
      if (head) refs.push(head.ref);
    }
    i++;
  }
  return refs;
}

// ---------- what a dish contains ----------

export type DishFacts = {
  ingredients: Ingredient[];
  allergens: AllergenId[];
  dietary: { vegetarian: boolean; vegan: boolean; gluten_free: boolean };
  spice: Dish["spice"];
};

const ALLERGEN_ORDER: AllergenId[] = ["gluten", "crustaceans", "eggs", "fish", "peanuts", "soy", "milk", "nuts", "celery", "mustard", "sesame", "sulphites", "lupin", "molluscs"];

export function factsFor(ingredients: Ingredient[], extra: AllergenId[] = [], opts: { claims: boolean; spice?: DishEntry["spice"] } = { claims: true }): DishFacts {
  const unique = [...new Map(ingredients.map((i) => [i.id, i])).values()];
  const set = new Set<AllergenId>([...unique.flatMap((i) => i.allergens), ...extra]);
  const allergens = ALLERGEN_ORDER.filter((a) => set.has(a));
  const cats = new Set(unique.map((i) => i.cat));
  const animal = cats.has("meat") || cats.has("fish") || cats.has("seafood");
  const dietary = opts.claims
    ? {
        vegetarian: !animal,
        vegan: !animal && !cats.has("dairy") && !cats.has("egg") && !cats.has("honey"),
        gluten_free: !set.has("gluten"),
      }
    : { vegetarian: false, vegan: false, gluten_free: false };
  const spice: Dish["spice"] = opts.spice ?? (unique.some((i) => i.hot) ? "mild" : "none");
  return { ingredients: unique, allergens, dietary, spice };
}

export const dishIngredients = (d: DishEntry) => d.ingredients.map((id) => ING_BY_ID.get(id)).filter((i): i is Ingredient => !!i);

export const dishFacts = (d: DishEntry) => factsFor(dishIngredients(d), d.extraAllergens, { claims: !d.varies, spice: d.spice });

/** Display name of an ingredient in the interface language. */
export const ingName = (i: Ingredient, locale: Locale) => i.names[locale][0] ?? i.names.en[0];

/** Names of an ingredient in the languages menus are written in, for the dictionary view. */
export const ingForeignNames = (i: Ingredient, locale: Locale) =>
  (["es", "it", "fr", "de", "pt", "ro", "en"] as const)
    .filter((l) => l !== locale)
    .map((l) => ({ lang: l, name: i.names[l][0] }))
    .filter((x) => x.name);

// ---------- search ----------

export type SearchHit = { kind: "dish"; dish: DishEntry; score: number } | { kind: "ing"; ing: Ingredient; score: number };

function scoreName(q: string, name: string): number {
  const n = norm(name);
  if (!n) return 0;
  if (n === q) return 4;
  if (n.startsWith(q)) return 3;
  if (n.split(" ").some((w) => w.startsWith(q))) return 2;
  if (q.length >= 3 && n.includes(q)) return 1;
  return 0;
}

/** Dishes and ingredients whose name (any language) matches the query, best first. */
export function search(query: string, locale: Locale, limit = 30): SearchHit[] {
  const q = norm(query);
  if (q.length < 2) return [];
  const hits: SearchHit[] = [];
  for (const d of DISHES) {
    const score = Math.max(...d.names.map((n) => scoreName(q, n)), scoreName(q, d.t[locale][0]), scoreName(q, d.t.en[0]));
    if (score) hits.push({ kind: "dish", dish: d, score: score + 0.5 });
  }
  for (const i of INGREDIENTS) {
    const score = Math.max(...NAME_LANGS.flatMap((l) => i.names[l].map((n) => scoreName(q, n))));
    if (score) hits.push({ kind: "ing", ing: i, score });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}

// ---------- decoding pasted menu text ----------

/** Texts the decoder writes into the result, in the interface language (from the i18n dictionary). */
export type DecodeTexts = {
  defaultSection: string;
  fallbackCuisine: string;
  unknownLanguage: string;
  summary: (recognised: number, total: number) => string;
  unknownDesc: string;
  unknownNote: string;
  notFoundDesc: string;
  partialDesc: (words: string) => string;
  partialNote: string;
  tracesNote: string;
  variesNote: string;
  localReason: string;
};

const PRICE_RE = /(?:^|\s)((?:€|\$|£|chf|lei|ron)\s?\d{1,4}(?:[.,]\d{1,2})?|\d{1,4}(?:[.,]\d{1,2})?\s?(?:€|eur|euro|euros|\$|£|lei|ron|chf|kr|zł)?)\s*$/i;
const LEAD_PRICE_RE = /^\s*((?:€|\$|£)\s?\d{1,4}(?:[.,]\d{1,2})?)\s+/;

function splitPrice(line: string): { text: string; price: string | null } {
  const clean = line.replace(/[.·…_\-–—]{2,}/g, " ").trim();
  const m = PRICE_RE.exec(clean);
  if (m && /\p{L}/u.test(clean.slice(0, m.index))) return { text: clean.slice(0, m.index).trim().replace(/[\s:,\-–—]+$/, ""), price: m[1].trim() };
  const lead = LEAD_PRICE_RE.exec(clean);
  if (lead) return { text: clean.slice(lead[0].length).trim(), price: lead[1].trim() };
  return { text: clean, price: null };
}

const SECTION_LOOKUP = new Map(SECTIONS.flatMap((s) => s.names.map((n) => [norm(n), s] as const)));
const UNKNOWN_NORM = UNKNOWN_DISH_PHRASES.map(norm);
const TRACES_NORM = TRACES_PHRASES.map(norm);

const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** Index of the first printed traces warning in a normalized line, or -1. */
function tracesAt(n: string): number {
  let at = -1;
  for (const p of TRACES_NORM) {
    const i = ` ${n} `.indexOf(` ${p} `);
    if (i >= 0 && (at < 0 || i < at)) at = i;
  }
  return at;
}

function currencyOf(prices: string[]): string | null {
  const all = prices.join(" ").toLowerCase();
  if (/€|eur/.test(all)) return "EUR";
  if (/£/.test(all)) return "GBP";
  if (/\$/.test(all)) return "USD";
  if (/lei|ron/.test(all)) return "RON";
  if (/chf/.test(all)) return "CHF";
  return null;
}

/**
 * Turns typed or pasted menu lines into the same result shape the AI returns, so the results screen,
 * allergen checks, filters and history all work the same way.
 */
export function decodeText(input: string, locale: Locale, texts: DecodeTexts): MenuResult | null {
  type Section = MenuResult["sections"][number];
  const sections: Section[] = [];
  let current: Section | null = null;
  const cuisineVotes = new Map<CuisineId, number>();
  const prices: string[] = [];
  const localDishes: string[] = [];
  let recognised = 0;
  let total = 0;
  let lastDish: Dish | null = null;

  const ensureSection = () => {
    if (!current) {
      current = { title_original: texts.defaultSection, title_translated: texts.defaultSection, dishes: [] };
      sections.push(current);
    }
    return current;
  };

  for (const raw of input.split(/\r?\n/)) {
    if (!/\p{L}/u.test(raw)) continue;
    const { text, price } = splitPrice(raw);
    const n = norm(text);
    if (!n) continue;

    // A whole-line warning ("May contain traces of nuts") belongs to the dish above it, never a dish itself
    if (tracesAt(n) === 0) {
      if (lastDish) lastDish.allergen_note = texts.tracesNote;
      continue;
    }

    // Headings have no price ("Pizza 9 €" is a dish). An all-caps line is a heading only when it names
    // nothing we know: menus printed in capitals must not lose "POLLO CON SALSA DE CACAHUETE".
    const heading = price ? undefined : SECTION_LOOKUP.get(n);
    const shouted = !price && text === text.toUpperCase() && /\p{Lu}/u.test(text) && n.split(" ").length <= 5;
    const namesUnknownDish = UNKNOWN_NORM.some((u) => ` ${n} `.includes(` ${u} `));
    if (heading || (shouted && !namesUnknownDish && scan(text).length === 0)) {
      current = { title_original: text, title_translated: heading ? heading.t[locale] : capitalize(text.toLowerCase()), dishes: [] };
      sections.push(current);
      continue;
    }

    total++;
    if (price) prices.push(price);
    const traces = tracesAt(n);
    // Words after "may contain traces of…" are a warning, not ingredients
    const contentText = traces > 0 ? n.slice(0, traces) : n;
    const unknown = UNKNOWN_NORM.some((p) => ` ${contentText} `.includes(` ${p} `));
    const refs = unknown ? [] : scan(contentText);
    const dishRef = refs.find((r): r is Extract<Ref, { kind: "dish" }> => r.kind === "dish")?.dish;
    const extraIngs = refs.filter((r): r is Extract<Ref, { kind: "ing" }> => r.kind === "ing").map((r) => r.ing);

    let dish: Dish;
    if (unknown || (!dishRef && extraIngs.length === 0)) {
      dish = {
        name_original: text,
        name_translated: text,
        pronunciation: null,
        price,
        description: unknown ? texts.unknownDesc : texts.notFoundDesc,
        ingredients: [],
        ingredients_known: false,
        allergens: [],
        custom_allergens: [],
        allergen_note: unknown ? texts.unknownNote : null,
        dietary: { vegetarian: false, vegan: false, gluten_free: false },
        spice: "none",
        local_favorite: false,
        local_note: null,
      };
    } else if (dishRef) {
      recognised++;
      cuisineVotes.set(dishRef.cuisine, (cuisineVotes.get(dishRef.cuisine) ?? 0) + 1);
      const own = dishIngredients(dishRef);
      const added = extraIngs.filter((i) => !own.some((o) => o.id === i.id));
      const facts = factsFor([...own, ...added], dishRef.extraAllergens, { claims: !dishRef.varies, spice: dishRef.spice });
      const [name, description] = dishRef.t[locale];
      dish = {
        name_original: text,
        name_translated: name,
        pronunciation: null,
        price,
        description,
        ingredients: facts.ingredients.map((i) => ingName(i, locale)),
        ingredients_known: true,
        allergens: facts.allergens,
        custom_allergens: [],
        allergen_note: dishRef.varies ? texts.variesNote : null,
        dietary: facts.dietary,
        spice: facts.spice,
        local_favorite: !!dishRef.local,
        local_note: null,
      };
      if (dishRef.local) localDishes.push(text);
    } else {
      const facts = factsFor(extraIngs, [], { claims: false });
      const words = facts.ingredients.map((i) => ingName(i, locale));
      dish = {
        name_original: text,
        name_translated: capitalize(words.join(", ")),
        pronunciation: null,
        price,
        description: texts.partialDesc(words.join(", ")),
        ingredients: words,
        ingredients_known: true,
        allergens: facts.allergens,
        custom_allergens: [],
        allergen_note: texts.partialNote,
        dietary: facts.dietary,
        spice: facts.spice,
        local_favorite: false,
        local_note: null,
        partial: true,
      };
    }
    if (traces > 0) dish.allergen_note = dish.allergen_note ? `${dish.allergen_note} ${texts.tracesNote}` : texts.tracesNote;
    ensureSection().dishes.push(dish);
    lastDish = dish;
  }

  const nonEmpty = sections.filter((s) => s.dishes.length > 0);
  if (!nonEmpty.length) return null;

  const top = [...cuisineVotes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const info = top ? CUISINES[top] : null;
  return {
    is_menu: true,
    restaurant_name: null,
    cuisine: info ? info.cuisine[locale] : texts.fallbackCuisine,
    country: info ? info.country[locale] : null,
    source_language: info ? info.language[locale] : texts.unknownLanguage,
    currency: currencyOf(prices),
    summary: texts.summary(recognised, total),
    sections: nonEmpty,
    local_picks: localDishes.slice(0, 3).map((name) => ({ dish_name_original: name, reason: texts.localReason })),
    ordering_tips: [],
    source: "dictionary",
  };
}
