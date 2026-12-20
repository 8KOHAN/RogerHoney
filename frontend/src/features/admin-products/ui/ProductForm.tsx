import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { Category } from "../../../entities/category/model/types";
import { useCatalogLanguages } from "../../../entities/catalog/model/useCatalogLanguages";
import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { NumericStepper } from "../../../shared/ui/numeric-stepper/NumericStepper";
import { CatalogTranslationEditor, type TranslationCompletionStatus } from "../../../shared/ui/catalog-translation-editor/CatalogTranslationEditor";
import { DropdownSelect } from "../../../shared/ui/dropdown-select/DropdownSelect";
import type {
  Product,
  ProductGalleryOrderItem,
  ProductImage,
  ProductInput,
  ProductTranslationDraft,
  ProductTranslationInput,
  ProductVariantInput,
} from "../../../entities/product/model/types";

type ProductFormProps = {
  product: Product | null;
  categories: Category[];
  isSaving: boolean;
  onCancel: () => void;
  onSave: (input: ProductInput, productId?: number) => Promise<unknown>;
  initialLanguageCode?: string;
};

type VariantDraft = ProductVariantInput & { key: string };
type GalleryDraft = {
  key: string;
  id?: number;
  file?: File;
  image_url: string;
  preview_url?: string;
  is_primary: boolean;
  is_legacy?: boolean;
  legacy_type?: "file" | "url";
};

const MAX_GALLERY_IMAGES = 10;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const PRICE_STEP = 50;

function createDefaultVariant(key: string, product: Product | null): VariantDraft {
  return {
    key,
    amount: product ? "" : "500",
    unit: "г",
    price: product?.price ?? "",
    sort_order: 0,
    is_active: true,
  };
}

function getProductImages(product: Product | null): ProductImage[] {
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

function ensurePrimary(images: GalleryDraft[]): GalleryDraft[] {
  if (!images.length) return images;
  const primaryIndex = images.findIndex((image) => image.is_primary);
  const selectedIndex = primaryIndex < 0 ? 0 : primaryIndex;
  return images.map((image, index) => ({ ...image, is_primary: index === selectedIndex }));
}

function getInitialTranslations(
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

export function ProductForm({ product, categories, isSaving, onCancel, onSave, initialLanguageCode }: ProductFormProps) {
  const { t } = useTranslation();
  const catalogLanguages = useCatalogLanguages();
  const primaryLanguageCode = catalogLanguages.find((language) => language.is_default)?.code
    ?? catalogLanguages.find((language) => language.code === "uk")?.code
    ?? "uk";
  const [translations, setTranslations] = useState<Record<string, ProductTranslationDraft>>({
    uk: { name: "", description: "" },
  });
  const [selectedLanguage, setSelectedLanguage] = useState("uk");
  const [category, setCategory] = useState("");
  const [variants, setVariants] = useState<VariantDraft[]>([]);
  const [variantUnit, setVariantUnit] = useState("г");
  const [gallery, setGallery] = useState<GalleryDraft[]>([]);
  const [localError, setLocalError] = useState("");
  const [draggedImageKey, setDraggedImageKey] = useState<string | null>(null);
  const keyCounter = useRef(0);
  const previewUrls = useRef(new Set<string>());

  const nextKey = (prefix: string) => {
    keyCounter.current += 1;
    return `${prefix}-${keyCounter.current}`;
  };

  const updateTranslation = (languageCode: string, field: "name" | "description", value: string) => {
    setTranslations((current) => ({
      ...current,
      [languageCode]: { ...current[languageCode], [field]: value },
    }));
  };

  const getTranslationStatus = (languageCode: string): TranslationCompletionStatus => {
    const translation: ProductTranslationDraft = translations[languageCode] ?? {};
    const hasName = Boolean(translation.name?.trim());
    const hasDescription = Boolean(translation.description?.trim());
    if (hasName && hasDescription) return "complete";
    if (!hasName && !hasDescription) return "empty";
    return "partial";
  };

  const currentTranslation = translations[selectedLanguage] ?? { name: "", description: "" };

  useEffect(() => {
    setTranslations(getInitialTranslations(product, primaryLanguageCode));
    const requestedLanguageCode = initialLanguageCode && catalogLanguages.some((language) => language.code === initialLanguageCode)
      ? initialLanguageCode
      : primaryLanguageCode;
    setSelectedLanguage(requestedLanguageCode);
    const initialCategory = product?.categories?.[0] ?? categories[0]?.id;
    setCategory(initialCategory === undefined ? "" : String(initialCategory));
    const currentVariants = product?.variants?.length
      ? [...product.variants]
        .sort((left, right) => left.sort_order - right.sort_order)
        .map((variant) => ({ ...variant, key: `variant-${variant.id}` }))
      : [createDefaultVariant(nextKey("variant"), product)];
    const sharedUnit = currentVariants[0]?.unit?.trim() || "г";
    setVariantUnit(sharedUnit);
    setVariants(currentVariants.map((variant, index) => ({
      ...variant,
      unit: sharedUnit,
      is_active: true,
      sort_order: index,
    })));
    const currentImages = getProductImages(product).map((image) => ({
      key: image.id === null ? nextKey("legacy") : `image-${image.id}`,
      id: image.id ?? undefined,
      image_url: image.image_url,
      is_primary: image.is_primary,
      is_legacy: image.is_legacy,
      legacy_type: image.legacy_type,
    }));
    setGallery(ensurePrimary(currentImages));
    setLocalError("");
    setDraggedImageKey(null);
  }, [product, categories, primaryLanguageCode, initialLanguageCode]);

  useEffect(() => {
    if (initialLanguageCode && catalogLanguages.some((language) => language.code === initialLanguageCode)) {
      setSelectedLanguage(initialLanguageCode);
    }
  }, [catalogLanguages, initialLanguageCode]);

  useEffect(() => () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrls.current.clear();
  }, []);

  const updateVariant = <K extends keyof ProductVariantInput>(key: string, field: K, value: ProductVariantInput[K]) => {
    setVariants((current) => current.map((variant) =>
      variant.key === key ? { ...variant, [field]: value } : variant,
    ));
  };

  const addVariant = () => {
    setVariants((current) => [...current, {
      ...createDefaultVariant(nextKey("variant"), null),
      unit: variantUnit,
      is_active: true,
    }].map((variant, index) => ({ ...variant, sort_order: index })));
    setLocalError("");
  };

  const removeVariant = (key: string) => {
    if (variants.length === 1) {
      setLocalError(t("adminProducts.remainingVariant"));
      return;
    }
    setVariants((current) => current
      .filter((variant) => variant.key !== key)
      .map((variant, index) => ({ ...variant, sort_order: index })));
    setLocalError("");
  };

  const moveVariant = (key: string, direction: -1 | 1) => {
    setVariants((current) => {
      const fromIndex = current.findIndex((variant) => variant.key === key);
      const toIndex = fromIndex + direction;
      if (fromIndex < 0 || toIndex < 0 || toIndex >= current.length) return current;
      const updated = [...current];
      [updated[fromIndex], updated[toIndex]] = [updated[toIndex], updated[fromIndex]];
      return updated.map((variant, index) => ({ ...variant, sort_order: index }));
    });
    setLocalError("");
  };

  const sortVariantsByAmount = () => {
    setVariants((current) => [...current].sort((left, right) => {
      const leftAmount = Number(left.amount);
      const rightAmount = Number(right.amount);
      const leftValid = Number.isFinite(leftAmount);
      const rightValid = Number.isFinite(rightAmount);
      if (leftValid && rightValid) return leftAmount - rightAmount;
      if (leftValid) return -1;
      if (rightValid) return 1;
      return 0;
    }).map((variant, index) => ({ ...variant, sort_order: index })));
    setLocalError("");
  };

  const addImages = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;

    if (gallery.length + files.length > MAX_GALLERY_IMAGES) {
      setLocalError(t("adminProducts.maxImages", { max: MAX_GALLERY_IMAGES }));
      return;
    }

    const invalidType = files.find((file) => !file.type.startsWith("image/"));
    if (invalidType) {
      setLocalError(t("adminProducts.fileNotImage", { name: invalidType.name }));
      return;
    }
    const oversized = files.find((file) => file.size > MAX_IMAGE_SIZE);
    if (oversized) {
      setLocalError(t("adminProducts.fileTooLarge", { name: oversized.name }));
      return;
    }

    const nextImages = files.map((file, index): GalleryDraft => {
      const previewUrl = URL.createObjectURL(file);
      previewUrls.current.add(previewUrl);
      return {
        key: nextKey("upload"),
        file,
        image_url: previewUrl,
        preview_url: previewUrl,
        is_primary: gallery.length === 0 && index === 0,
      };
    });
    setGallery((current) => ensurePrimary([...current, ...nextImages]));
    setLocalError("");
  };

  const removeImage = (key: string) => {
    setGallery((current) => {
      const removed = current.find((image) => image.key === key);
      if (removed?.preview_url) {
        URL.revokeObjectURL(removed.preview_url);
        previewUrls.current.delete(removed.preview_url);
      }
      return ensurePrimary(current.filter((image) => image.key !== key));
    });
    setLocalError("");
  };

  const moveImage = (fromKey: string, toKey: string) => {
    setGallery((current) => {
      const fromIndex = current.findIndex((image) => image.key === fromKey);
      const toIndex = current.findIndex((image) => image.key === toKey);
      if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return current;
      const updated = [...current];
      [updated[fromIndex], updated[toIndex]] = [updated[toIndex], updated[fromIndex]];
      return ensurePrimary(updated);
    });
  };

  const setPrimaryImage = (key: string) => {
    setGallery((current) => current.map((image) => ({ ...image, is_primary: image.key === key })));
  };

  const buildGalleryPayload = (): { order: ProductGalleryOrderItem[]; files: File[] } => {
    const files: File[] = [];
    const order = gallery.map((image) => {
      const base = { is_primary: image.is_primary };
      if (image.file) {
        const uploadIndex = files.length;
        files.push(image.file);
        return { ...base, upload_index: uploadIndex };
      }
      if (image.is_legacy && image.legacy_type) {
        return { ...base, legacy_type: image.legacy_type };
      }
      if (image.id !== undefined) {
        return { ...base, id: image.id };
      }
      return base;
    });
    return { order, files };
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError("");

    const primaryTranslation: ProductTranslationDraft = translations[primaryLanguageCode] ?? {};
    if (!primaryTranslation.name?.trim() || !primaryTranslation.description?.trim()) {
      setSelectedLanguage(primaryLanguageCode);
      setLocalError(t("adminTranslations.primaryProductRequired"));
      return;
    }
    if (!categories.length) {
      setLocalError(t("adminProducts.needFirstCategory"));
      return;
    }
    if (!category || !categories.some((item) => item.id === Number(category))) {
      setLocalError(t("adminProducts.chooseCategoryError"));
      return;
    }
    if (!variants.length) {
      setLocalError(t("adminProducts.needVariant"));
      return;
    }
    const invalidVariant = variants.find((variant) => {
      const amount = Number(variant.amount);
      const price = Number(variant.price);
      return !Number.isFinite(amount) || amount <= 0 || !variantUnit.trim()
        || !Number.isFinite(price) || price <= 0;
    });
    if (invalidVariant) {
      setLocalError(t("adminProducts.variantRequired"));
      return;
    }
    if (gallery.length > MAX_GALLERY_IMAGES) {
      setLocalError(t("adminProducts.maxImages", { max: MAX_GALLERY_IMAGES }));
      return;
    }

    const variantsInput = variants.map((variant, index): ProductVariantInput => ({
      ...(variant.id === undefined ? {} : { id: variant.id }),
      amount: variant.amount.trim(),
      unit: variantUnit.trim(),
      price: Number(variant.price).toFixed(2),
      sort_order: index,
      is_active: true,
    }));
    const cheapestVariant = [...variantsInput]
      .sort((left, right) => Number(left.price) - Number(right.price))[0];
    const galleryPayload = buildGalleryPayload();
    const translationCodes = new Set([
      ...catalogLanguages.map((language) => language.code),
      primaryLanguageCode,
    ]);
    const existingTranslationCodes = new Set(
      (product?.translations ?? []).map((translation) => translation.language),
    );
    const incompleteTranslationCode = [...translationCodes].find((languageCode) => {
      if (languageCode === primaryLanguageCode) return false;
      const translation: ProductTranslationDraft = translations[languageCode] ?? {};
      return !translation.name?.trim() && Boolean(translation.description?.trim());
    });
    if (incompleteTranslationCode) {
      setSelectedLanguage(incompleteTranslationCode);
      setLocalError(t("adminTranslations.translationNameRequired"));
      return;
    }

    const translationsPayload: ProductTranslationInput[] = [...translationCodes].flatMap((languageCode) => {
      const translation: ProductTranslationDraft = translations[languageCode] ?? {};
      const name = translation.name?.trim() ?? "";
      const description = translation.description?.trim() ?? "";
      if (languageCode === primaryLanguageCode || name) {
        return [{ language: languageCode, name, description }];
      }
      if (existingTranslationCodes.has(languageCode)) {
        return [{ language: languageCode, delete: true }];
      }
      return [];
    });

    try {
      await onSave({
        name: (primaryTranslation.name ?? "").trim(),
        description: (primaryTranslation.description ?? "").trim(),
        price: cheapestVariant.price,
        categories: [Number(category)],
        variants: variantsInput,
        galleryOrder: galleryPayload.order,
        galleryFiles: galleryPayload.files,
        translations: translationsPayload,
      }, product?.id);
      onCancel();
    } catch (error) {
      setLocalError(error instanceof Error ? error.message : t("adminProducts.saveError"));
    }
  };

  return (
    <form className="admin-form" onSubmit={(event) => void handleSubmit(event)}>
      <div className="admin-form-heading">
        <div>
          <span className="admin-kicker">{t("adminProducts.formKicker")}</span>
          <h3>{product ? t("adminProducts.editTitle") : t("adminProducts.newTitle")}</h3>
        </div>
        <button type="button" className="admin-icon-button" onClick={onCancel} aria-label={t("adminProducts.closeForm")}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>

      {localError && <p className="admin-alert" role="alert">{localError}</p>}

      <CatalogTranslationEditor
        title={t("adminTranslations.productTitle")}
        description={t("adminTranslations.productDescription")}
        languages={catalogLanguages}
        selectedLanguage={selectedLanguage}
        onLanguageChange={setSelectedLanguage}
        getStatus={getTranslationStatus}
      >
        <label className="admin-field">
          <span>{t("adminProducts.name")}{selectedLanguage === primaryLanguageCode ? " *" : ""}</span>
          <input
            value={currentTranslation.name ?? ""}
            onChange={(event) => updateTranslation(selectedLanguage, "name", event.target.value)}
            maxLength={150}
            required={selectedLanguage === primaryLanguageCode}
          />
        </label>

        <label className="admin-field">
          <span>{t("adminProducts.descriptionLabel")}{selectedLanguage === primaryLanguageCode ? " *" : ""}</span>
          <textarea
            value={currentTranslation.description ?? ""}
            onChange={(event) => updateTranslation(selectedLanguage, "description", event.target.value)}
            rows={4}
            maxLength={5000}
            required={selectedLanguage === primaryLanguageCode}
          />
        </label>
      </CatalogTranslationEditor>

      <div className="admin-field admin-product-category">
        <span id="admin-product-category-label">{t("adminProducts.category")} *</span>
        <DropdownSelect
          className="admin-category-select"
          options={categories.map((item) => ({ value: String(item.id), label: item.name }))}
          value={category}
          onChange={(value) => setCategory(String(value ?? ""))}
          placeholder={t("adminProducts.chooseCategory")}
          ariaLabelledBy="admin-product-category-label"
          required
          disabled={!categories.length}
        />
      </div>

      <section className="admin-product-variants" aria-labelledby="product-variants-heading">
        <div className="admin-gallery-heading">
          <div>
            <h4 id="product-variants-heading">{t("adminProducts.variantsTitle")}</h4>
            <p>{t("adminProducts.variantsHelp")}</p>
          </div>
          <div className="admin-variant-heading-actions">
            <button type="button" className="admin-button admin-button--quiet" onClick={sortVariantsByAmount}>
              {t("adminProducts.sortAscending")}
            </button>
            <button type="button" className="admin-button admin-button--quiet" onClick={addVariant}>＋ {t("adminProducts.addVariant")}</button>
          </div>
        </div>

        <div className="admin-variant-common">
          <label className="admin-field">
            <span>{t("adminProducts.unit")} *</span>
            <input
              value={variantUnit}
              onChange={(event) => {
                const nextUnit = event.target.value;
                setVariantUnit(nextUnit);
                setVariants((current) => current.map((variant) => ({ ...variant, unit: nextUnit })));
              }}
              placeholder={t("adminProducts.unitPlaceholder")}
              maxLength={20}
              required
            />
          </label>
          <span>{t("adminProducts.sharedUnit")}</span>
        </div>

        <div className="admin-variant-list">
          {variants.map((variant, index) => (
            <article className="admin-variant-card" key={variant.key}>
              <div className="admin-variant-card-heading">
                <div className="admin-variant-order-controls">
                  <span>{t("adminProducts.variantLabel", { index: String(index + 1).padStart(2, "0") })}</span>
                  <div className="admin-variant-order-actions" aria-label={t("adminProducts.variantOrder", { index: index + 1 })}>
                    <button
                      type="button"
                      onClick={() => moveVariant(variant.key, -1)}
                      disabled={index === 0}
                      aria-label={t("adminProducts.moveUp", { index: index + 1 })}
                      title={t("adminProducts.moveUp", { index: index + 1 })}
                    >
                      <ArrowIcon direction="up" size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveVariant(variant.key, 1)}
                      disabled={index === variants.length - 1}
                      aria-label={t("adminProducts.moveDown", { index: index + 1 })}
                      title={t("adminProducts.moveDown", { index: index + 1 })}
                    >
                      <ArrowIcon direction="down" size={14} />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  className="admin-text-danger"
                  onClick={() => removeVariant(variant.key)}
                  aria-label={t("adminProducts.deleteVariant", { index: index + 1 })}
                  disabled={variants.length === 1}
                >
                  {t("adminProducts.remove")}
                </button>
              </div>
              <div className="admin-variant-fields">
                <label className="admin-field">
                  <span>{t("adminProducts.quantity")} *</span>
                  <NumericStepper
                    min={0.001}
                    step="any"
                    stepAmount={1}
                    value={variant.amount}
                    onChange={(value) => updateVariant(variant.key, "amount", value)}
                    ariaLabel={t("adminProducts.quantityAria", { index: index + 1 })}
                    increaseLabel={t("adminProducts.increaseQuantity", { index: index + 1 })}
                    decreaseLabel={t("adminProducts.decreaseQuantity", { index: index + 1 })}
                    placeholder="500"
                    required
                  />
                </label>
                <label className="admin-field admin-variant-price-field">
                  <span>{t("adminProducts.price")} *</span>
                  <NumericStepper
                    min={0.01}
                    step={0.01}
                    stepAmount={PRICE_STEP}
                    value={variant.price}
                    onChange={(value) => updateVariant(variant.key, "price", value)}
                    ariaLabel={t("adminProducts.priceAria", { index: index + 1 })}
                    increaseLabel={t("adminProducts.increasePrice")}
                    decreaseLabel={t("adminProducts.decreasePrice")}
                    required
                  />
                </label>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="admin-product-gallery" aria-labelledby="product-gallery-heading">
        <div className="admin-gallery-heading">
          <div>
            <h4 id="product-gallery-heading">{t("adminProducts.galleryTitle")}</h4>
            <p>{t("adminProducts.galleryHelp", { max: MAX_GALLERY_IMAGES })}</p>
          </div>
          <span className="admin-gallery-count">{gallery.length}/{MAX_GALLERY_IMAGES}</span>
        </div>

        <div className="admin-gallery-grid">
          {gallery.map((image, index) => (
            <article
              className={`admin-gallery-item${image.is_primary ? " is-primary" : ""}${draggedImageKey === image.key ? " is-dragging" : ""}`}
              key={image.key}
              draggable
              onDragStart={(event) => {
                setDraggedImageKey(image.key);
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", image.key);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const fromKey = event.dataTransfer.getData("text/plain") || draggedImageKey;
                if (fromKey) moveImage(fromKey, image.key);
                setDraggedImageKey(null);
              }}
              onDragEnd={() => setDraggedImageKey(null)}
            >
              <div className="admin-gallery-image-wrap">
                <img src={image.preview_url || image.image_url} alt={t("adminProducts.photoAlt", { index: index + 1 })} />
                <span className="admin-gallery-order">{String(index + 1).padStart(2, "0")}</span>
                <button
                  type="button"
                  className="admin-gallery-remove"
                  onClick={() => removeImage(image.key)}
                  aria-label={t("adminProducts.deletePhoto", { index: index + 1 })}
                >×</button>
              </div>
              <div className="admin-gallery-actions">
                <div className="admin-gallery-order-actions">
                  <button
                    type="button"
                    onClick={() => index > 0 && moveImage(image.key, gallery[index - 1].key)}
                    disabled={index === 0}
                    aria-label={t("adminProducts.movePhotoUp", { index: index + 1 })}
                  ><ArrowIcon direction="up" size={14} /></button>
                  <button
                    type="button"
                    onClick={() => index < gallery.length - 1 && moveImage(image.key, gallery[index + 1].key)}
                    disabled={index === gallery.length - 1}
                    aria-label={t("adminProducts.movePhotoDown", { index: index + 1 })}
                  ><ArrowIcon direction="down" size={14} /></button>
                </div>
                <button
                  type="button"
                  className="admin-gallery-primary"
                  onClick={() => setPrimaryImage(image.key)}
                  disabled={image.is_primary}
                >
                  {image.is_primary ? t("adminProducts.primaryImage") : t("adminProducts.makePrimary")}
                </button>
              </div>
            </article>
          ))}
          {gallery.length < MAX_GALLERY_IMAGES && (
            <label className="admin-gallery-add">
              <span className="admin-gallery-add-icon">＋</span>
              <strong>{t("common.addPhoto")}</strong>
              <small>{t("common.photoFormat")}</small>
              <input type="file" accept="image/*" multiple onChange={addImages} />
            </label>
          )}
        </div>
      </section>

      <div className="admin-form-actions">
        <button type="button" className="admin-button admin-button--quiet" onClick={onCancel}>{t("common.cancel")}</button>
        <button type="submit" className="admin-button admin-button--primary" disabled={isSaving || !categories.length}>
          {isSaving ? t("adminProducts.savingForm") : product ? t("adminProducts.saveChanges") : t("adminProducts.create")}
        </button>
      </div>
    </form>
  );
}