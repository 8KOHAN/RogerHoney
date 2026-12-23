import type {
  Product,
  ProductImage,
  ProductTranslationDraft,
} from "../../../../../../entities/product/model/types";
import type { GalleryDraft, VariantDraft } from "../model/types";

export const MAX_GALLERY_IMAGES = 10;
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
export const PRICE_STEP = 50;

export function createDefaultVariant(key: string, product: Product | null): VariantDraft {
  return {
    key,
    amount: product ? "" : "500",
    unit: "г",
    price: product?.price ?? "",
    sort_order: 0,
    is_active: true,
  };
}

export function getProductImages(product: Product | null): ProductImage[] {
  if (!product) return [];
  if (product.images?.length) return product.images;
  if (product.image_url) {
    return [{
      id: null,
      image_url: product.image_url,
      sort_order: 0,
      is_primary: true,
      is_legacy: true,
      legacy_type: "url",
    }];
  }
  return [];
}

export function ensurePrimary(images: GalleryDraft[]): GalleryDraft[] {
  if (!images.length) return images;
  const primaryIndex = images.findIndex((image) => image.is_primary);
  const selectedIndex = primaryIndex < 0 ? 0 : primaryIndex;
  return images.map((image, index) => ({ ...image, is_primary: index === selectedIndex }));
}

export function getInitialTranslations(
  product: Product | null,
  primaryLanguageCode: string,
): Record<string, ProductTranslationDraft> {
  const translations: Record<string, ProductTranslationDraft> = Object.fromEntries(
    (product?.translations ?? []).map((translation) => [translation.language, {
      name: translation.name,
      description: translation.description,
    }]),
  );
  const primaryTranslation: ProductTranslationDraft = translations[primaryLanguageCode] ?? {};

  translations[primaryLanguageCode] = {
    ...primaryTranslation,
    name: primaryTranslation.name ?? product?.name ?? "",
    description: primaryTranslation.description ?? product?.description ?? "",
  };

  return translations;
}
