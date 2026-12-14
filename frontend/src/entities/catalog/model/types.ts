export interface CatalogLanguage {
  id: number;
  code: string;
  name: string;
  native_name: string;
  is_active: boolean;
  is_default: boolean;
  is_system?: boolean;
  is_required?: boolean;
  sort_order: number;
}

export interface CatalogTranslation {
  language_code: string;
  language_name: string;
  native_name: string;
  name: string;
  description: string;
  is_complete: boolean;
}

export interface CatalogTranslationInput {
  language_code: string;
  name: string;
  description: string;
}

export interface CatalogLanguageInput {
  code: string;
  name: string;
  native_name: string;
}
