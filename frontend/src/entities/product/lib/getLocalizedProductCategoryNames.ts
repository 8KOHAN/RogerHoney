import type { Category } from "../../category/model/types";
import { getLocalizedCategory } from "../../category/lib/getLocalizedCategory";
import type { Product } from "../model/types";

/**
 * Resolve category labels from the current category translations instead of
 * using category names embedded in a product response for a previous locale.
 */
export function getLocalizedProductCategoryNames(
  product: Pick<Product, "categories" | "category_names" | "category_name">,
  categories: Category[],
  language?: string,
): string[] {
  const translatedNames = (product.categories ?? [])
    .map((categoryId) => categories.find((category) => category.id === categoryId))
    .filter((category): category is Category => category !== undefined)
    .map((category) => getLocalizedCategory(category, language).name);

  if (translatedNames.length > 0) return translatedNames;
  if (product.category_names?.length > 0) return product.category_names;
  return product.category_name ? [product.category_name] : [];
}
