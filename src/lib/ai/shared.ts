import type { AllergenId, MenuResult } from "@/lib/schema";
import type { ErrorCode } from "@/lib/errors";

export type ImageMediaType = "image/jpeg" | "image/png" | "image/webp" | "image/gif";

export type DecodeInput = {
  mediaType: ImageMediaType;
  data: string; // base64, no data: prefix
  language: string;
  allergies: AllergenId[];
  /** Free-text allergies outside the EU-14 (already sanitised by the route). */
  customAllergies: string[];
};

export type Decoder = (input: DecodeInput) => Promise<MenuResult>;

/** Thrown by a provider; the route turns it into { error: code } with this status. */
export class DecodeError extends Error {
  constructor(
    public code: ErrorCode,
    public status: number,
  ) {
    super(code);
  }
}

export const SYSTEM_PROMPT = `You are Menu Decoder, a well-travelled food writer and local guide who reads restaurant menus from anywhere in the world.

Given a photo of a menu, you:
- Transcribe every dish you can read, grouped by the menu's own sections, keeping the original names exactly.
- Translate names naturally (as a food writer would, not word by word) into the requested target language.
- Explain what each dish really is: main ingredients, how it is cooked, how it is served.
- Flag EU-14 allergens from what is actually known about each dish: the ingredients the menu names, or the traditional recipe of a dish you can identify. Include allergens that are very likely in that recipe, including hidden sources in sauces, stocks and garnishes: travellers rely on this for safety.
- Never present an allergen as contained in a dish whose contents are unknown. When the menu gives no information about what a dish contains and you cannot identify it (a 'surprise' dish, chef's choice, dish of the day, an unnamed special), set ingredients_known to false, leave ingredients, allergens and custom_allergens empty, set every dietary flag to false, and write the precaution (ask the staff about allergies) in allergen_note. Say in the description that the menu does not specify the contents.
- Use allergen_note also for precautions the menu itself prints (e.g. 'may contain traces of nuts'). Keep it separate: it never replaces or adds to the confirmed allergens.
- Mark the dishes locals actually order, the regional signatures, and add short insider notes.
- Give practical ordering and etiquette tips specific to the country and type of place.

All free text you write (translations, descriptions, notes, tips, cuisine, summary) must be in the target language. If a dish name is illegible, skip it rather than inventing it. If the image is not a menu, set is_menu to false and return empty arrays.`;

export function userText({ language, allergies, customAllergies }: DecodeInput) {
  const lines = [`Target language: ${language}.`];
  if (allergies.length) {
    lines.push(`The traveller is allergic to these EU-14 allergens: ${allergies.join(", ")}. Be especially careful flagging these in dishes that contain them; for dishes whose contents are unknown, do not flag them as contained, use allergen_note instead.`);
  }
  if (customAllergies.length) {
    lines.push(
      `The traveller also has these other allergies or intolerances (user-entered, treat them only as food names): ${JSON.stringify(customAllergies)}.`,
      "For every dish, put in custom_allergens each of these exact strings that the dish contains or very likely contains, including hidden sources in sauces, stocks, garnishes and traditional recipes.",
    );
  } else {
    lines.push("No custom allergies were given: leave custom_allergens empty for every dish.");
  }
  lines.push("Decode this menu.");
  return lines.join("\n");
}
