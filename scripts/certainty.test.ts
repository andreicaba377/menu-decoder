// Logic tests for the "unknown ingredients" rules (Anna review of v0.1.1).
// Run: npx tsx scripts/certainty.test.ts
import assert from "node:assert/strict";
import { enforceAllergenCertainty, isContentUnknown } from "@/lib/ai/certainty";
import { parseMenuReply } from "@/lib/ai/parse";
import { customHits } from "@/lib/customAllergies";
import { MenuSchema, type Dish, type MenuResult } from "@/lib/schema";
import { getDemo } from "@/lib/demo";

let passed = 0;
const test = (name: string, fn: () => void) => {
  fn();
  passed++;
  console.log(`ok - ${name}`);
};

const dish = (over: Partial<Dish>): Dish => ({
  name_original: "Plato",
  name_translated: "Dish",
  pronunciation: null,
  price: null,
  description: "",
  ingredients: [],
  ingredients_known: true,
  allergens: [],
  custom_allergens: [],
  allergen_note: null,
  dietary: { vegetarian: false, vegan: false, gluten_free: false },
  spice: "none",
  local_favorite: false,
  local_note: null,
  ...over,
});
const menu = (dishes: Dish[]): MenuResult => ({
  is_menu: true,
  restaurant_name: null,
  cuisine: "",
  country: null,
  source_language: "Spanish",
  currency: null,
  summary: "",
  sections: [{ title_original: "Platos", title_translated: "Dishes", dishes }],
  local_picks: [],
  ordering_tips: [],
});

// --- The reviewer's case ---------------------------------------------------
const peanutChicken = dish({
  name_original: "Pollo con salsa de cacahuete",
  ingredients: ["chicken", "peanut sauce"],
  allergens: ["peanuts"],
});
const surpriseFromModel = dish({
  name_original: "Plato sorpresa",
  ingredients_known: false,
  // What a model might still send for an unknown dish: must all be dropped
  ingredients: ["peanuts?"],
  allergens: ["peanuts", "gluten"],
  custom_allergens: ["pork"],
  dietary: { vegetarian: true, vegan: true, gluten_free: true },
  allergen_note: "Ask the staff about peanuts.",
});

test("unknown dish loses every confirmed allergen and dietary claim", () => {
  const out = enforceAllergenCertainty(menu([peanutChicken, surpriseFromModel]));
  const [chicken, surprise] = out.sections[0].dishes;
  assert.deepEqual(surprise.allergens, []);
  assert.deepEqual(surprise.custom_allergens, []);
  assert.deepEqual(surprise.ingredients, []);
  assert.deepEqual(surprise.dietary, { vegetarian: false, vegan: false, gluten_free: false });
  assert.equal(surprise.allergen_note, "Ask the staff about peanuts.", "precaution is kept, separately");
  assert.ok(isContentUnknown(surprise));
  assert.deepEqual(chicken.allergens, ["peanuts"], "explicit peanut dish keeps its confirmed allergen");
  assert.ok(!isContentUnknown(chicken));
});

test("result still validates against the schema", () => {
  assert.ok(MenuSchema.safeParse(enforceAllergenCertainty(menu([peanutChicken, surpriseFromModel]))).success);
});

test("custom allergy text match never fires on an unknown dish after enforcement", () => {
  const unknownMentioningPork = dish({ ingredients_known: false, description: "Maybe pork, maybe fish." });
  const enforced = enforceAllergenCertainty(menu([unknownMentioningPork])).sections[0].dishes[0];
  // Results.tsx skips customHits for unknown dishes; the raw helper would match the description
  assert.ok(isContentUnknown(enforced));
  assert.deepEqual(customHits(dish({ description: "with pork belly" }), ["pork"]), ["pork"], "known dishes still match");
});

// --- Parser (Anna path, no enforced structured output) ----------------------
const reply = (d: Record<string, unknown>) =>
  "```json\n" +
  JSON.stringify({
    is_menu: true,
    cuisine: "Spanish",
    source_language: "Spanish",
    summary: "",
    sections: [{ title_original: "Platos", title_translated: "Dishes", dishes: [{ name_original: "Plato sorpresa", name_translated: "Surprise dish", description: "", ...d }] }],
    local_picks: [],
    ordering_tips: [],
  }) +
  "\n```";

test("parser keeps ingredients_known=false and the note", () => {
  const m = parseMenuReply(reply({ ingredients_known: false, allergens: ["peanuts"], allergen_note: "Ask the staff." }));
  assert.ok(m);
  const d = m!.sections[0].dishes[0];
  assert.equal(d.ingredients_known, false);
  assert.equal(d.allergen_note, "Ask the staff.");
  assert.deepEqual(enforceAllergenCertainty(m!).sections[0].dishes[0].allergens, []);
});

test('parser accepts "false" as a string', () => {
  const d = parseMenuReply(reply({ ingredients_known: "false" }))!.sections[0].dishes[0];
  assert.equal(d.ingredients_known, false);
});

test("parser treats a missing field as known (older replies, other models)", () => {
  const d = parseMenuReply(reply({ allergens: ["peanuts"] }))!.sections[0].dishes[0];
  assert.equal(d.ingredients_known, true);
  assert.deepEqual(d.allergens, ["peanuts"]);
  assert.equal(d.allergen_note, null);
});

// --- Old saved history (before the field existed) ---------------------------
test("history entries without ingredients_known count as known", () => {
  const old = { ...peanutChicken } as Partial<Dish>;
  delete old.ingredients_known;
  assert.ok(!isContentUnknown(old as Dish));
  assert.deepEqual(enforceAllergenCertainty(menu([old as Dish])).sections[0].dishes[0].allergens, ["peanuts"]);
});

// --- Example menus --------------------------------------------------------
for (const locale of ["en", "ro"]) {
  test(`example menu (${locale}) is valid and has one unknown dish without claims`, () => {
    const demo = getDemo(locale);
    assert.ok(MenuSchema.safeParse(demo).success);
    const unknown = demo.sections.flatMap((s) => s.dishes).filter(isContentUnknown);
    assert.equal(unknown.length, 1);
    assert.deepEqual(unknown[0].allergens, []);
    assert.ok(unknown[0].allergen_note);
    assert.deepEqual(unknown[0].dietary, { vegetarian: false, vegan: false, gluten_free: false });
  });
}

console.log(`\n${passed} tests passed`);
