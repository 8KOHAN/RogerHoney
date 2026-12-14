import type { Product } from "../model/types";
import { normalizeLanguage } from "../../../shared/i18n";

/**
 * Prefer a returned language-specific translation when present; the API's
 * already-localized fields remain the fallback for public catalog responses.
 */
export function getLocalizedProduct(product: Product, language?: string) {
  const locale = normalizeLanguage(language);
  const translation = product.translations?.find((item) => item.language === locale);

  return {
    ...product,
    name: translation?.name ?? product.name,
    description: translation?.description ?? product.description,
  };
}
