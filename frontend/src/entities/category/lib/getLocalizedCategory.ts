import type { Category } from "../model/types";
import { normalizeLanguage } from "../../../shared/i18n";

export function getLocalizedCategory(category: Category, language?: string) {
  const locale = normalizeLanguage(language);
  const translation = category.translations?.find((item) => item.language === locale);

  return {
    ...category,
    name: translation?.name ?? category.name,
  };
}
