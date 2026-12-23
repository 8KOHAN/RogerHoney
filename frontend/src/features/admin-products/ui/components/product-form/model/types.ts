import type { ProductVariantInput } from "../../../../../../entities/product/model/types";

export type VariantDraft = ProductVariantInput & { key: string };

export type GalleryDraft = {
  key: string;
  id?: number;
  file?: File;
  image_url: string;
  preview_url?: string;
  is_primary: boolean;
  is_legacy?: boolean;
  legacy_type?: "file" | "url";
};

