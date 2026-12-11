import type { Category } from "../model/types";

export function getCategoryPath(categoryId: number, categories: Category[]): string {
  const initialCategory = categories.find((category) => category.id === categoryId);
  if (!initialCategory) return "Категорію не знайдено";

  const names: string[] = [];
  const visited = new Set<number>();
  let current: Category | undefined = initialCategory;

  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    names.unshift(current.name);
    const parentId = current.parent;
    current = parentId === null
      ? undefined
      : categories.find((category) => category.id === parentId);
  }

  return names.join(" / ");
}
