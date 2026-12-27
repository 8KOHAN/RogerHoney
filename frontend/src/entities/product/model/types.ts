import type { AvatarBackground, UserRole } from "../../user/model/types";

export interface ProductVariant {
  id: number;
  amount: string;
  unit: string;
  price: string;
  sort_order: number;
  is_active: boolean;
}

export interface ProductImage {
  id: number | null;
  image_url: string;
  sort_order: number;
  is_primary: boolean;
  is_legacy?: boolean;
  legacy_type?: "file" | "url";
}

export interface ProductTranslation {
  language: string;
  name: string;
  description: string;
  updated_at?: string;
}

export interface ProductTranslationDraft {
  name?: string;
  description?: string;
}

export interface ProductTranslationInput {
  language: string;
  name?: string;
  description?: string;
  delete?: boolean;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price: string;
  categories: number[];
  category_names: string[];
  category_name: string;
  image_url: string;
  images?: ProductImage[];
  variants?: ProductVariant[];
  /** Translation rows returned by the API for authenticated catalog administrators. */
  translations?: ProductTranslation[];
}

export interface ProductVariantInput {
  id?: number;
  amount: string;
  unit: string;
  price: string;
  sort_order: number;
  is_active: boolean;
}

export interface ProductGalleryOrderItem {
  id?: number;
  upload_index?: number;
  legacy_type?: "file" | "url";
  is_primary: boolean;
}

export interface ProductInput {
  name: string;
  description: string;
  price: string;
  categories: number[];
  variants: ProductVariantInput[];
  galleryOrder: ProductGalleryOrderItem[];
  galleryFiles: File[];
  /** Translation input follows the backend's list-based JSON contract. */
  translations?: ProductTranslationInput[];
  /** Kept for backwards compatibility with the previous single-image form. */
  image?: File | null;
  clear_image?: boolean;
}

export interface ProductComment {
  id: number;
  product_id: number;
  product_name: string;
  author_id: number;
  author_name: string;
  author_role: UserRole;
  author_can_comment: boolean;
  author_avatar_background: AvatarBackground;
  author_avatar_letter: string;
  parent_id: number | null;
  reply_to_id: number | null;
  reply_to_author_name: string;
  reply_to_text: string;
  reply_count: number;
  text: string;
  created_at: string;
}

