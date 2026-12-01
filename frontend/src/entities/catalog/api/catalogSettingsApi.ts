import { api } from "../../../shared/api/client";

export interface CatalogSettings {
  products_per_page: number;
  updated_at?: string;
}

export const getCatalogSettings = () => api.get<CatalogSettings>("/catalog-settings/");

export const updateCatalogSettings = (productsPerPage: number) =>
  api.patch<CatalogSettings>("/catalog-settings/", { products_per_page: productsPerPage });
