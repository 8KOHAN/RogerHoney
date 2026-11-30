export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  parent: number | null;
}

export interface CategoryInput {
  name: string;
  slug?: string;
  description: string;
  parent: number | null;
}
