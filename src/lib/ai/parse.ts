import { z } from "zod";
import { ALLERGEN_IDS, MenuSchema, SPICE_LEVELS, type MenuResult } from "@/lib/schema";

/**
 * For models without enforced structured output (Anna's llm.complete): pull the JSON object out
 * of the reply, fill harmless gaps with defaults and validate against MenuSchema.
 * Returns null when the reply cannot be turned into a valid menu.
 */
export function parseMenuReply(text: string): MenuResult | null {
  const json = extractJson(text);
  if (json === undefined) return null;
  const parsed = MenuSchema.safeParse(coerceMenu(json));
  return parsed.success ? parsed.data : null;
}

/** The JSON Schema we ask the model to follow, as compact text for the prompt. */
export function menuJsonSchemaText(): string {
  const { $schema: _ignored, ...schema } = z.toJSONSchema(MenuSchema) as Record<string, unknown>;
  void _ignored;
  return JSON.stringify(schema);
}

function extractJson(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const candidates = [fenced?.[1], text];
  for (const c of candidates) {
    if (!c) continue;
    const start = c.indexOf("{");
    const end = c.lastIndexOf("}");
    if (start < 0 || end <= start) continue;
    try {
      return JSON.parse(c.slice(start, end + 1));
    } catch {
      /* try the next candidate */
    }
  }
  return undefined;
}

const str = (v: unknown, d = "") => (typeof v === "string" ? v : typeof v === "number" ? String(v) : d);
const strOrNull = (v: unknown) => (typeof v === "string" && v.trim() ? v : typeof v === "number" ? String(v) : null);
const bool = (v: unknown) => v === true || v === "true";
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const strArr = (v: unknown) => arr(v).filter((x): x is string => typeof x === "string" && x.trim() !== "");

const ALLERGEN_ALIASES: Record<string, (typeof ALLERGEN_IDS)[number]> = {
  egg: "eggs",
  dairy: "milk",
  lactose: "milk",
  "tree nuts": "nuts",
  tree_nuts: "nuts",
  nut: "nuts",
  peanut: "peanuts",
  crustacean: "crustaceans",
  shellfish: "crustaceans",
  mollusc: "molluscs",
  mollusks: "molluscs",
  sulfites: "sulphites",
  sulphur_dioxide: "sulphites",
  soya: "soy",
  wheat: "gluten",
};

function coerceAllergens(v: unknown) {
  const out = new Set<(typeof ALLERGEN_IDS)[number]>();
  for (const raw of strArr(v)) {
    const k = raw.trim().toLowerCase();
    const id = (ALLERGEN_IDS as readonly string[]).includes(k) ? (k as (typeof ALLERGEN_IDS)[number]) : ALLERGEN_ALIASES[k];
    if (id) out.add(id);
  }
  return [...out];
}

function coerceDish(d: unknown) {
  const o = (d && typeof d === "object" ? d : {}) as Record<string, unknown>;
  const diet = (o.dietary && typeof o.dietary === "object" ? o.dietary : {}) as Record<string, unknown>;
  const spice = str(o.spice).toLowerCase();
  return {
    name_original: str(o.name_original, str(o.name_translated)),
    name_translated: str(o.name_translated, str(o.name_original)),
    pronunciation: strOrNull(o.pronunciation),
    price: strOrNull(o.price),
    description: str(o.description),
    ingredients: strArr(o.ingredients),
    allergens: coerceAllergens(o.allergens),
    custom_allergens: strArr(o.custom_allergens),
    // Unknown only when the model says so explicitly; a missing field means the dish was identified
    ingredients_known: !(o.ingredients_known === false || o.ingredients_known === "false"),
    allergen_note: strOrNull(o.allergen_note),
    dietary: { vegetarian: bool(diet.vegetarian), vegan: bool(diet.vegan), gluten_free: bool(diet.gluten_free) },
    spice: (SPICE_LEVELS as readonly string[]).includes(spice) ? spice : "none",
    local_favorite: bool(o.local_favorite),
    local_note: strOrNull(o.local_note),
  };
}

function coerceMenu(j: unknown) {
  const o = (j && typeof j === "object" ? j : {}) as Record<string, unknown>;
  const sections = arr(o.sections)
    .map((s) => {
      const so = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
      return {
        title_original: str(so.title_original, str(so.title_translated)),
        title_translated: str(so.title_translated, str(so.title_original)),
        dishes: arr(so.dishes)
          .map(coerceDish)
          .filter((d) => d.name_original || d.name_translated),
      };
    })
    .filter((s) => s.dishes.length > 0);
  return {
    is_menu: o.is_menu === undefined ? sections.length > 0 : bool(o.is_menu),
    restaurant_name: strOrNull(o.restaurant_name),
    cuisine: str(o.cuisine),
    country: strOrNull(o.country),
    source_language: str(o.source_language),
    currency: strOrNull(o.currency),
    summary: str(o.summary),
    sections,
    local_picks: arr(o.local_picks)
      .map((p) => {
        const po = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
        return { dish_name_original: str(po.dish_name_original), reason: str(po.reason) };
      })
      .filter((p) => p.dish_name_original),
    ordering_tips: strArr(o.ordering_tips),
  };
}
