import type { Product } from "../model/types";
import { normalizeLanguage } from "../../../shared/i18n";

/**
 * Select translated product fields when the API provides them.
 * Until then, the API's source-language content remains unchanged rather than
 * pretending to translate data that has not been translated.
 */
export function getLocalizedProduct(product: Product, language?: string) {
  const locale = normalizeLanguage(language);
  const translation = product.translations?.[locale];

  return {
    ...product,
    name: translation?.name ?? product.name,
    description: translation?.description ?? product.description,
    category_name: translation?.category_name ?? product.category_name,
    category_names: translation?.category_names ?? product.category_names,
  };
}
