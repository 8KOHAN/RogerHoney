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

export interface Product {
  id: number;
  name: string;
  description: string;
  price: string;
  category: number;
  category_name: string;
  image_url: string;
  images?: ProductImage[];
  variants?: ProductVariant[];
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
  category: number;
  variants: ProductVariantInput[];
  galleryOrder: ProductGalleryOrderItem[];
  galleryFiles: File[];
  /** Kept for backwards compatibility with the previous single-image form. */
  image?: File | null;
  clear_image?: boolean;
}
