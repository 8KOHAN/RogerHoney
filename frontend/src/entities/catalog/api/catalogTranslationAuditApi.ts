import { api } from "../../../shared/api/client";

export type CatalogAuditEntityType = "product" | "category";
export type CatalogAuditMissingField = "name" | "description";

export interface CatalogTranslationAuditSummary {
  products_count: number;
  categories_count: number;
  languages_count: number;
  checked_translations: number;
  incomplete_translations: number;
  required_fields: number;
  missing_fields: number;
  missing_product_names: number;
  missing_product_descriptions: number;
  missing_category_names: number;
  completion_percentage: number;
}

export interface CatalogTranslationAuditLanguage {
  code: string;
  name: string;
  native_name: string;
  is_active: boolean;
  is_default: boolean;
  products_count: number;
  categories_count: number;
  required_fields: number;
  missing_fields: number;
  missing_product_names: number;
  missing_product_descriptions: number;
  missing_category_names: number;
  incomplete_translations: number;
  completion_percentage: number;
}

export interface CatalogTranslationAuditItem {
  id: string;
  entity_type: CatalogAuditEntityType;
  entity_id: number;
  entity_name: string;
  slug: string | null;
  language_code: string;
  language_name: string;
  language_native_name: string;
  translation_exists: boolean;
  missing_fields: CatalogAuditMissingField[];
}

export interface CatalogTranslationAuditReport {
  summary: CatalogTranslationAuditSummary;
  languages: CatalogTranslationAuditLanguage[];
  items: CatalogTranslationAuditItem[];
}

export const getCatalogTranslationAudit = () =>
  api.get<CatalogTranslationAuditReport>("/catalog-translation-audit/");
