import { z } from "zod";

export const ALLERGEN_IDS = [
  "gluten",
  "crustaceans",
  "eggs",
  "fish",
  "peanuts",
  "soy",
  "milk",
  "nuts",
  "celery",
  "mustard",
  "sesame",
  "sulphites",
  "lupin",
  "molluscs",
] as const;

export type AllergenId = (typeof ALLERGEN_IDS)[number];

export const SPICE_LEVELS = ["none", "mild", "medium", "hot"] as const;

export const DishSchema = z.object({
  name_original: z.string().describe("Dish name exactly as printed on the menu"),
  name_translated: z.string().describe("Natural translation of the dish name in the target language"),
  pronunciation: z
    .string()
    .nullable()
    .describe("Simple phonetic pronunciation of the original name for a traveller, or null if not useful"),
  price: z.string().nullable().describe("Price as printed, including currency symbol, or null"),
  description: z
    .string()
    .describe("1-2 sentences in the target language explaining what the dish actually is and how it is prepared"),
  ingredients: z.array(z.string()).describe("Main ingredients, in the target language"),
  allergens: z.array(z.enum(ALLERGEN_IDS)).describe("EU-14 allergens that are present or very likely present"),
  custom_allergens: z
    .array(z.string())
    .describe(
      "Which of the traveller's custom allergies (listed in the request, outside the EU-14) this dish contains or very likely contains, copied exactly as written in the request. Empty array if none apply or none were given.",
    ),
  dietary: z.object({
    vegetarian: z.boolean(),
    vegan: z.boolean(),
    gluten_free: z.boolean(),
  }),
  spice: z.enum(SPICE_LEVELS),
  local_favorite: z.boolean().describe("True if locals typically order this dish / it is a regional signature"),
  local_note: z
    .string()
    .nullable()
    .describe("Short insider note in the target language (how locals eat it, when, with what), or null"),
});

export const MenuSchema = z.object({
  is_menu: z.boolean().describe("False if the image is not a food/drink menu"),
  restaurant_name: z.string().nullable(),
  cuisine: z.string().describe("Cuisine style, in the target language, e.g. 'Trattorie toscană'"),
  country: z.string().nullable().describe("Most likely country/region, in the target language"),
  source_language: z.string().describe("Language the menu is written in, named in the target language"),
  currency: z.string().nullable(),
  summary: z.string().describe("2-3 sentence overview of the menu and the kind of place it is, in the target language"),
  sections: z.array(
    z.object({
      title_original: z.string(),
      title_translated: z.string(),
      dishes: z.array(DishSchema),
    }),
  ),
  local_picks: z
    .array(
      z.object({
        dish_name_original: z.string().describe("Must match a name_original from sections"),
        reason: z.string().describe("Why locals order it, in the target language"),
      }),
    )
    .describe("2-4 dishes a local would order here"),
  ordering_tips: z.array(z.string()).describe("3-5 practical etiquette / ordering tips for this place, in the target language"),
});

export type Dish = z.infer<typeof DishSchema>;
export type MenuResult = z.infer<typeof MenuSchema>;

export type DecodeRequest = {
  image: string; // data URL
  language: string;
  allergies: AllergenId[];
};
