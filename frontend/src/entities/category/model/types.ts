import type { SupportedLanguage } from "../../../shared/i18n";

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  parent: number | null;
  /** Optional translations returned by the API when multilingual catalog content is enabled. */
  translations?: Partial<Record<SupportedLanguage, Partial<Pick<Category, "name" | "description">>>>;
}

export interface CategoryInput {
  name: string;
  slug?: string;
  description: string;
  parent: number | null;
}
