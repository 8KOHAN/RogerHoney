import { api } from "../../../shared/api/client";
import type { CatalogLanguage } from "../model/types";

export type { CatalogLanguage } from "../model/types";

/**
 * Fetch catalog languages.
 *
 * The management screen can request inactive languages as well. The server may
 * ignore this query parameter when it already returns every language.
 */
export const getCatalogLanguages = (includeInactive = false) => {
  const query = includeInactive ? "?include_inactive=true" : "";
  return api.get<CatalogLanguage[]>(`/catalog-languages/${query}`);
};

export interface CreateCatalogLanguageInput {
  code: string;
  name: string;
  native_name?: string;
  is_active?: boolean;
  is_default?: boolean;
  is_system?: boolean;
  sort_order?: number;
}

/** Create a catalog language while keeping compatibility with simple form callers. */
export function createCatalogLanguage(input: CreateCatalogLanguageInput | string, name?: string) {
  const payload: CreateCatalogLanguageInput = typeof input === "string"
    ? { code: input, name: name ?? input }
    : input;

  return api.post<CatalogLanguage>("/catalog-languages/", payload);
}

export function updateCatalogLanguage(id: number, input: Partial<Pick<CatalogLanguage, "is_active" | "sort_order">>) {
  return api.patch<CatalogLanguage>(`/catalog-languages/${id}/`, input);
}
