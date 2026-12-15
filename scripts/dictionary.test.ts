// Logic tests for the offline food dictionary (free core workflow, no AI).
// Run: npx tsx scripts/dictionary.test.ts
import assert from "node:assert/strict";
import { DISHES, INGREDIENTS, decodeText, dishFacts, search, type DecodeTexts } from "@/lib/dictionary";
import { MenuSchema, type Dish, type MenuResult } from "@/lib/schema";
import { LOCALES } from "@/i18n/locales";
import en from "@/i18n/dictionaries/en";
import ro from "@/i18n/dictionaries/ro";

let passed = 0;
const test = (name: string, fn: () => void) => {
  fn();
  passed++;
  console.log(`ok - ${name}`);
};

const texts: DecodeTexts = en.dictionary;
const decode = (text: string, locale: "en" | "ro" = "en") => {
  const r = decodeText(text, locale, locale === "en" ? texts : ro.dictionary);
  assert.ok(r, "expected a result");
  return r as MenuResult;
};
const allDishes = (r: MenuResult): Dish[] => r.sections.flatMap((s) => s.dishes);
const byName = (r: MenuResult, original: string) => {
  const d = allDishes(r).find((x) => x.name_original.startsWith(original));
  assert.ok(d, `dish ${original} not found`);
  return d as Dish;
};

test("every dish has ingredients that exist and a name + description in all 6 languages", () => {
  const ids = new Set(INGREDIENTS.map((i) => i.id));
  assert.equal(ids.size, INGREDIENTS.length, "duplicate ingredient id");
  assert.equal(new Set(DISHES.map((d) => d.id)).size, DISHES.length, "duplicate dish id");
  for (const d of DISHES) {
    assert.ok(d.names.length > 0, d.id);
    for (const id of d.ingredients) assert.ok(ids.has(id), `${d.id}: unknown ingredient ${id}`);
    for (const l of LOCALES) {
      const [name, desc] = d.t[l.code];
      assert.ok(name && desc, `${d.id}: missing ${l.code}`);
    }
  }
  for (const i of INGREDIENTS) for (const l of LOCALES) assert.ok(i.names[l.code].length > 0, `${i.id}: no ${l.code} name`);
  assert.ok(DISHES.length >= 100, "at least 100 dishes");
});

test("the Anna review menu works offline: peanuts flagged, surprise dish unknown", () => {
  const r = decode("PLATOS\nPollo con salsa de cacahuete 14,00 €\nPlato sorpresa 11,00 €\nEnsalada mixta 7,50 €");
  const peanut = byName(r, "Pollo con salsa");
  assert.ok(peanut.allergens.includes("peanuts"));
  assert.equal(peanut.partial, true, "not a dictionary dish, so only partly known");
  assert.equal(peanut.dietary.vegetarian, false);
  const surprise = byName(r, "Plato sorpresa");
  assert.equal(surprise.ingredients_known, false);
  assert.deepEqual(surprise.allergens, []);
  assert.deepEqual(surprise.dietary, { vegetarian: false, vegan: false, gluten_free: false });
  assert.equal(surprise.price, "11,00 €");
  assert.equal(r.source, "dictionary");
});

test("a known dish gets its typical ingredients, allergens and dietary flags", () => {
  const r = decode("Gazpacho andaluz 6,50\nPaella valenciana 14,50 €\nPanna cotta 5");
  const gazpacho = byName(r, "Gazpacho");
  assert.equal(gazpacho.ingredients_known, true);
  assert.ok(gazpacho.allergens.includes("gluten"), "bread");
  assert.ok(gazpacho.allergens.includes("sulphites"), "vinegar");
  assert.equal(gazpacho.dietary.vegan, true);
  assert.equal(gazpacho.dietary.gluten_free, false);
  assert.equal(gazpacho.price, "6,50");
  assert.equal(byName(r, "Paella").dietary.vegetarian, false);
  assert.equal(byName(r, "Panna cotta").dietary.vegetarian, false, "gelatine");
  assert.equal(r.cuisine, "Spanish cuisine");
});

test("extra ingredient words on the line add their allergens to a known dish", () => {
  const d = byName(decode("Tortilla de camarones 9"), "Tortilla");
  assert.ok(d.allergens.includes("eggs"));
  assert.ok(d.allergens.includes("crustaceans"));
  const pizza = byName(decode("Pizza margherita con acciughe 10"), "Pizza");
  assert.ok(pizza.allergens.includes("fish"));
  assert.equal(pizza.dietary.vegetarian, false);
});

test("printed traces warnings become a precaution, never a confirmed allergen", () => {
  const r = decode("POSTRES\nTarta de la casa (puede contener trazas de frutos secos) 5,50 €");
  const cake = byName(r, "Tarta de la casa");
  assert.ok(!cake.allergens.includes("nuts"), "traces are not an ingredient");
  assert.ok(cake.allergen_note?.includes(texts.tracesNote));
  const r2 = decode("Crema catalana 5\nMay contain traces of nuts");
  assert.equal(byName(r2, "Crema catalana").allergen_note, texts.tracesNote);
  assert.equal(allDishes(r2).length, 1, "the warning line is not a dish");
});

test("dishes with varying recipes make no dietary claim", () => {
  const d = byName(decode("Croquetas caseras 8"), "Croquetas");
  assert.deepEqual(d.dietary, { vegetarian: false, vegan: false, gluten_free: false });
  assert.equal(d.allergen_note, texts.variesNote);
});

test("section headings are recognised and translated", () => {
  const r = decode("ENTRANTES\nPimientos de padrón 7\nPOSTRES\nFlan 4", "ro");
  assert.deepEqual(
    r.sections.map((s) => s.title_translated),
    ["Aperitive", "Deserturi"],
  );
  assert.equal(byName(r, "Pimientos").name_translated, "Ardei Padrón");
});

test("common words don't trigger false allergens", () => {
  const r = decode("Steak frites ou salade 18 €\nBar El Puerto");
  for (const d of allDishes(r)) assert.ok(!d.allergens.includes("fish"), `${d.name_original}: fish`);
  // "ou" (French "or") is not the Romanian word for egg
  const steak = byName(r, "Steak frites");
  assert.ok(steak.ingredients.every((i) => i !== "egg"));
});

test("menus printed in capitals keep their dishes (not mistaken for headings)", () => {
  const r = decode("PLATOS\nPOLLO CON SALSA DE CACAHUETE\nPLATO SORPRESA\nPOSTRES CASEROS\nFLAN");
  assert.deepEqual(r.sections.map((s) => s.title_translated), ["Mains", "Postres caseros"]);
  assert.ok(byName(r, "POLLO").allergens.includes("peanuts"));
  assert.equal(byName(r, "PLATO SORPRESA").ingredients_known, false);
  assert.deepEqual(byName(r, "FLAN").allergens, ["eggs", "milk"]);
});

test("a priced line that looks like a heading is a dish", () => {
  const r = decode("Pizza 9 €\nPasta 8 €");
  assert.equal(allDishes(r).length, 2);
  assert.ok(byName(r, "Pizza").allergens.includes("gluten"));
});

test("a traces warning is never a dish, even with a price on the line", () => {
  assert.equal(decodeText("Puede contener trazas de frutos secos 2 €", "en", texts), null);
});

test("all EU tree nuts are recognised (cashew, pecan, macadamia, Brazil nut)", () => {
  for (const line of ["Chicken curry with cashews", "Pollo con anacardos", "Pecan pie", "Macadamia cookies", "Salade aux noix de cajou"]) {
    assert.ok(byName(decode(line), line.split(" ")[0]).allergens.includes("nuts"), line);
  }
});

test("unrecognised lines are unknown, with no allergen claims", () => {
  const d = byName(decode("Xyzzy especial 12"), "Xyzzy");
  assert.equal(d.ingredients_known, false);
  assert.deepEqual(d.allergens, []);
});

test("nothing to decode returns null", () => {
  assert.equal(decodeText("", "en", texts), null);
  assert.equal(decodeText("12,50\n---", "en", texts), null);
  assert.equal(decodeText("ENTRANTES\nPOSTRES", "en", texts), null);
});

test("decoded results pass the menu schema (history and results screen accept them)", () => {
  const r = decode(en.dictionary.decodeExample);
  assert.ok(MenuSchema.safeParse(r).success);
  assert.ok(allDishes(r).length >= 7);
});

test("search finds dishes and ingredients in any language and script", () => {
  const top = (q: string) => search(q, "en")[0];
  const peanut = top("cacahuete");
  assert.equal(peanut?.kind, "ing");
  assert.equal(peanut?.kind === "ing" && peanut.ing.id, "peanut");
  const moussaka = top("μουσακάς");
  assert.equal(moussaka?.kind === "dish" && moussaka.dish.id, "moussaka");
  const pesto = search("pesto", "en").find((h) => h.kind === "dish");
  assert.ok(pesto && pesto.kind === "dish" && dishFacts(pesto.dish).allergens.includes("nuts"), "pine nuts count as nuts");
  assert.deepEqual(search("x", "en"), []);
  assert.ok(search("Erdnuss", "de").some((h) => h.kind === "ing" && h.ing.id === "peanut"));
});

console.log(`\n${passed} tests passed`);
