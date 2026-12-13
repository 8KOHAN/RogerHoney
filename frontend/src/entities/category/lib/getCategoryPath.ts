import type { Category } from "../model/types";
import { getLocalizedCategory } from "./getLocalizedCategory";
import { normalizeLanguage } from "../../../shared/i18n";

export function getCategoryPath(
  categoryId: number,
  categories: Category[],
  language?: string,
  notFoundLabel?: string,
): string {
  const initialCategory = categories.find((category) => category.id === categoryId);
  if (!initialCategory) return notFoundLabel ?? (normalizeLanguage(language) === "uk" ? "Категорію не знайдено" : "Category not found");

  const names: string[] = [];
  let current: Category | undefined = initialCategory;
  const visited = new Set<number>();

  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    names.unshift(getLocalizedCategory(current, language).name);
    current = current.parent === null ? undefined : categories.find((category) => category.id === current?.parent);
  }

  return names.join(" / ");
}
