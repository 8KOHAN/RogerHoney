export interface CategoryTranslation {
  language: string;
  name: string;
  updated_at?: string;
}

export interface CategoryTranslationInput {
  language: string;
  name?: string;
  delete?: boolean;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  parent: number | null;
  /** Translation rows returned by the API for authenticated catalog administrators. */
  translations?: CategoryTranslation[];
}

export interface CategoryInput {
  /** Legacy single-language field; do not send it together with translations. */
  name?: string;
  slug?: string;
  parent?: number | null;
  /** The API accepts translations as a list of language-specific objects. */
  translations?: CategoryTranslationInput[];
}
