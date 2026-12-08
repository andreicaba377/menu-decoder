import type { Dish, MenuResult } from "@/lib/schema";

/**
 * A dish whose contents the menu does not disclose (a "surprise" dish, chef's choice…) must never
 * show a confirmed allergen or a dietary claim, whatever the model returned. Older results saved
 * before this field existed count as known.
 */
export const isContentUnknown = (dish: Pick<Dish, "ingredients_known">) => dish.ingredients_known === false;

export function enforceAllergenCertainty(menu: MenuResult): MenuResult {
  return {
    ...menu,
    sections: menu.sections.map((section) => ({
      ...section,
      dishes: section.dishes.map((dish) =>
        isContentUnknown(dish)
          ? {
              ...dish,
              ingredients: [],
              allergens: [],
              custom_allergens: [],
              dietary: { vegetarian: false, vegan: false, gluten_free: false },
            }
          : dish,
      ),
    })),
  };
}
