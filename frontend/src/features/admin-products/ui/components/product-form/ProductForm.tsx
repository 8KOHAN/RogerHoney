import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { Category } from "../../../../../entities/category/model/types";
import { useCatalogLanguages } from "../../../../../entities/catalog/model/useCatalogLanguages";
import { CatalogTranslationEditor, type TranslationCompletionStatus } from "../../../../../shared/ui/catalog-translation-editor/CatalogTranslationEditor";
import { DropdownSelect } from "../../../../../shared/ui/dropdown-select/DropdownSelect";
import type {
    Product,
    ProductGalleryOrderItem,
    ProductInput,
    ProductTranslationDraft,
    ProductTranslationInput,
    ProductVariantInput,
} from "../../../../../entities/product/model/types";
import type { GalleryDraft, VariantDraft } from "./model/types";
import {
    MAX_GALLERY_IMAGES,
    MAX_IMAGE_SIZE,
    createDefaultVariant,
    ensurePrimary,
    getInitialTranslations,
    getProductImages,
} from "./lib/productFormHelpers";
import { ProductVariantsSection } from "../product-variants-section/ProductVariantsSection";
import { ProductGallerySection } from "../product-gallery-section/ProductGallerySection";
import "./ProductForm.css";

type ProductFormProps = {
    product: Product | null;
    categories: Category[];
    isSaving: boolean;
    onCancel: () => void;
    onSave: (input: ProductInput, productId?: number) => Promise<unknown>;
    initialLanguageCode?: string;
};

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

    const updateVariant = (key: string, field: "amount" | "price", value: string) => {
        setVariants((current) => current.map((variant) =>
            variant.key === key ? { ...variant, [field]: value } : variant,
        ));
    };

    const updateVariantUnit = (unit: string) => {
        setVariantUnit(unit);
        setVariants((current) => current.map((variant) => ({ ...variant, unit })));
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

        const translationsPayload = [...translationCodes].flatMap<ProductTranslationInput>((languageCode) => {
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

            <ProductVariantsSection
                variants={variants}
                variantUnit={variantUnit}
                onVariantUnitChange={updateVariantUnit}
                onSortAscending={sortVariantsByAmount}
                onAddVariant={addVariant}
                onRemoveVariant={removeVariant}
                onMoveVariant={moveVariant}
                onUpdateVariant={updateVariant}
            />

            <ProductGallerySection
                key={product?.id ?? "new"}
                gallery={gallery}
                onAddImages={addImages}
                onRemoveImage={removeImage}
                onMoveImage={moveImage}
                onSetPrimaryImage={setPrimaryImage}
            />

            <div className="admin-form-actions">
                <button type="button" className="admin-button admin-button--quiet" onClick={onCancel}>{t("common.cancel")}</button>
                <button type="submit" className="admin-button admin-button--primary" disabled={isSaving || !categories.length}>
                    {isSaving ? t("adminProducts.savingForm") : product ? t("adminProducts.saveChanges") : t("adminProducts.create")}
                </button>
            </div>
        </form>
    );
}