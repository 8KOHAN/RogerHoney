export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  parent: number | null;
  /** Optional translations returned by the API when multilingual catalog content is enabled. */
  translations?: Record<string, Partial<Pick<Category, "name" | "description">>>;
}

export interface CategoryInput {
  name: string;
  slug?: string;
  description: string;
  parent: number | null;
  translations?: Record<string, Partial<Pick<Category, "name" | "description">>>;
}
