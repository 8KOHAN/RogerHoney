import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { Category } from "../../../entities/category/model/types";
import { ArrowIcon } from "../../../shared/ui/ArrowIcon";
import { NumericStepper } from "../../../shared/ui/NumericStepper";
import type {
  Product,
  ProductGalleryOrderItem,
  ProductImage,
  ProductInput,
  ProductVariantInput,
} from "../../../entities/product/model/types";

type ProductFormProps = {
  product: Product | null;
  categories: Category[];
  isSaving: boolean;
  onCancel: () => void;
  onSave: (input: ProductInput, productId?: number) => Promise<unknown>;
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

export function ProductForm({ product, categories, isSaving, onCancel, onSave }: ProductFormProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [variants, setVariants] = useState<VariantDraft[]>([]);
  const [variantUnit, setVariantUnit] = useState("г");
  const [gallery, setGallery] = useState<GalleryDraft[]>([]);
  const [localError, setLocalError] = useState("");
  const [draggedImageKey, setDraggedImageKey] = useState<string | null>(null);
  const keyCounter = useRef(0);
  const categoryDropdownRef = useRef<HTMLDivElement | null>(null);
  const previewUrls = useRef(new Set<string>());

  const nextKey = (prefix: string) => {
    keyCounter.current += 1;
    return `${prefix}-${keyCounter.current}`;
  };

  useEffect(() => {
    setName(product?.name ?? "");
    setDescription(product?.description ?? "");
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
  }, [product, categories]);

  useEffect(() => () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrls.current.clear();
  }, []);

  useEffect(() => {
    if (!categoryOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !categoryDropdownRef.current?.contains(event.target)) {
        setCategoryOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCategoryOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [categoryOpen]);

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
      setLocalError("У товару має залишатися щонайменше один варіант фасування.");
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
      setLocalError(`Можна додати не більше ${MAX_GALLERY_IMAGES} зображень до одного товару.`);
      return;
    }

    const invalidType = files.find((file) => !file.type.startsWith("image/"));
    if (invalidType) {
      setLocalError(`Файл «${invalidType.name}» не є зображенням.`);
      return;
    }
    const oversized = files.find((file) => file.size > MAX_IMAGE_SIZE);
    if (oversized) {
      setLocalError(`Файл «${oversized.name}» перевищує 5 МБ.`);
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

    if (!categories.length) {
      setLocalError("Спочатку створіть хоча б одну категорію.");
      return;
    }
    if (!category || !categories.some((item) => item.id === Number(category))) {
      setLocalError("Оберіть категорію для товару.");
      return;
    }
    if (!variants.length) {
      setLocalError("Додайте хоча б один варіант фасування.");
      return;
    }
    const invalidVariant = variants.find((variant) => {
      const amount = Number(variant.amount);
      const price = Number(variant.price);
      return !Number.isFinite(amount) || amount <= 0 || !variantUnit.trim()
        || !Number.isFinite(price) || price <= 0;
    });
    if (invalidVariant) {
      setLocalError("Для кожного фасування вкажіть кількість і ціну, а також спільну одиницю виміру.");
      return;
    }
    if (gallery.length > MAX_GALLERY_IMAGES) {
      setLocalError(`Можна додати не більше ${MAX_GALLERY_IMAGES} зображень до одного товару.`);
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

    try {
      await onSave({
        name: name.trim(),
        description: description.trim(),
        price: cheapestVariant.price,
        categories: [Number(category)],
        variants: variantsInput,
        galleryOrder: galleryPayload.order,
        galleryFiles: galleryPayload.files,
      }, product?.id);
      onCancel();
    } catch (error) {
      setLocalError(error instanceof Error ? error.message : "Не вдалося зберегти товар.");
    }
  };

  return (
    <form className="admin-form" onSubmit={(event) => void handleSubmit(event)}>
      <div className="admin-form-heading">
        <div>
          <span className="admin-kicker">КАТАЛОГ / ТОВАР</span>
          <h3>{product ? "Редагувати товар" : "Новий товар"}</h3>
        </div>
        <button type="button" className="admin-icon-button" onClick={onCancel} aria-label="Закрити форму">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>

      {localError && <p className="admin-alert" role="alert">{localError}</p>}

      <div className="admin-product-basics">
        <label className="admin-field">
          <span>Назва товару *</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={150}
            required
          />
        </label>

        <div className="admin-field admin-product-category">
          <span id="admin-product-category-label">Категорія *</span>
          <div className="admin-category-select" ref={categoryDropdownRef}>
            <button
              type="button"
              className="admin-category-select-trigger"
              aria-label={`Категорія: ${categories.find((item) => String(item.id) === category)?.name ?? "Оберіть категорію"}`}
              aria-haspopup="listbox"
              aria-expanded={categoryOpen}
              aria-controls="admin-product-category-options"
              aria-required="true"
              disabled={!categories.length}
              onClick={() => setCategoryOpen((open) => !open)}
            >
              <span className={category ? "" : "is-placeholder"}>
                {categories.find((item) => String(item.id) === category)?.name ?? "Оберіть категорію"}
              </span>
              <span className={`admin-category-select-chevron${categoryOpen ? " is-open" : ""}`} aria-hidden="true" />
            </button>
            {categoryOpen && (
              <div
                className="admin-category-select-menu"
                id="admin-product-category-options"
                role="listbox"
                aria-labelledby="admin-product-category-label"
              >
                {categories.map((item) => {
                  const isSelected = String(item.id) === category;
                  return (
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`admin-category-select-option${isSelected ? " is-selected" : ""}`}
                      key={item.id}
                      onClick={() => {
                        setCategory(String(item.id));
                        setCategoryOpen(false);
                      }}
                    >
                      <span>{item.name}</span>
                      {isSelected && <span className="admin-category-select-check" aria-hidden="true">✓</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <label className="admin-field">
        <span>Опис *</span>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={4}
          maxLength={5000}
          required
        />
      </label>

      <section className="admin-product-variants" aria-labelledby="product-variants-heading">
        <div className="admin-gallery-heading">
          <div>
            <h4 id="product-variants-heading">Фасування та ціни</h4>
            <p>Назва й опис товару спільні. Для кожного фасування задайте кількість і ціну.</p>
          </div>
          <div className="admin-variant-heading-actions">
            <button type="button" className="admin-button admin-button--quiet" onClick={sortVariantsByAmount}>
              За зростанням кількості
            </button>
            <button type="button" className="admin-button admin-button--quiet" onClick={addVariant}>＋ Додати варіант</button>
          </div>
        </div>

        <div className="admin-variant-common">
          <label className="admin-field">
            <span>Одиниця виміру *</span>
            <input
              value={variantUnit}
              onChange={(event) => {
                const nextUnit = event.target.value;
                setVariantUnit(nextUnit);
                setVariants((current) => current.map((variant) => ({ ...variant, unit: nextUnit })));
              }}
              placeholder="г, кг, мл, л, шт."
              maxLength={20}
              required
            />
          </label>
          <span>Спільна для всіх фасувань</span>
        </div>

        <div className="admin-variant-list">
          {variants.map((variant, index) => (
            <article className="admin-variant-card" key={variant.key}>
              <div className="admin-variant-card-heading">
                <div className="admin-variant-order-controls">
                  <span>ФАСУВАННЯ {String(index + 1).padStart(2, "0")}</span>
                  <div className="admin-variant-order-actions" aria-label={`Порядок фасування ${index + 1}`}>
                    <button
                      type="button"
                      onClick={() => moveVariant(variant.key, -1)}
                      disabled={index === 0}
                      aria-label={`Перемістити фасування ${index + 1} вище`}
                      title="Перемістити вище"
                    >
                      <ArrowIcon direction="up" size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveVariant(variant.key, 1)}
                      disabled={index === variants.length - 1}
                      aria-label={`Перемістити фасування ${index + 1} нижче`}
                      title="Перемістити нижче"
                    >
                      <ArrowIcon direction="down" size={14} />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  className="admin-text-danger"
                  onClick={() => removeVariant(variant.key)}
                  aria-label={`Видалити варіант ${index + 1}`}
                  disabled={variants.length === 1}
                >
                  Видалити
                </button>
              </div>
              <div className="admin-variant-fields">
                <label className="admin-field">
                  <span>Кількість *</span>
                  <NumericStepper
                    min={0.001}
                    step="any"
                    stepAmount={1}
                    value={variant.amount}
                    onChange={(value) => updateVariant(variant.key, "amount", value)}
                    ariaLabel={`Кількість фасування ${index + 1}`}
                    increaseLabel={`Збільшити кількість фасування ${index + 1}`}
                    decreaseLabel={`Зменшити кількість фасування ${index + 1}`}
                    placeholder="500"
                    required
                  />
                </label>
                <label className="admin-field admin-variant-price-field">
                  <span>Ціна, ₴ *</span>
                  <NumericStepper
                    min={0.01}
                    step={0.01}
                    stepAmount={PRICE_STEP}
                    value={variant.price}
                    onChange={(value) => updateVariant(variant.key, "price", value)}
                    ariaLabel={`Ціна фасування ${index + 1}`}
                    increaseLabel="Збільшити ціну на 50 гривень"
                    decreaseLabel="Зменшити ціну на 50 гривень"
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
            <h4 id="product-gallery-heading">Фотографії товару</h4>
            <p>До {MAX_GALLERY_IMAGES} фото. Перетягніть картки, щоб змінити порядок, або оберіть головне фото.</p>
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
                <img src={image.preview_url || image.image_url} alt={`Фото товару ${index + 1}`} />
                <span className="admin-gallery-order">{String(index + 1).padStart(2, "0")}</span>
                <button
                  type="button"
                  className="admin-gallery-remove"
                  onClick={() => removeImage(image.key)}
                  aria-label={`Видалити фото ${index + 1}`}
                >×</button>
              </div>
              <div className="admin-gallery-actions">
                <div className="admin-gallery-order-actions">
                  <button
                    type="button"
                    onClick={() => index > 0 && moveImage(image.key, gallery[index - 1].key)}
                    disabled={index === 0}
                    aria-label={`Перемістити фото ${index + 1} вище`}
                  ><ArrowIcon direction="up" size={14} /></button>
                  <button
                    type="button"
                    onClick={() => index < gallery.length - 1 && moveImage(image.key, gallery[index + 1].key)}
                    disabled={index === gallery.length - 1}
                    aria-label={`Перемістити фото ${index + 1} нижче`}
                  ><ArrowIcon direction="down" size={14} /></button>
                </div>
                <button
                  type="button"
                  className="admin-gallery-primary"
                  onClick={() => setPrimaryImage(image.key)}
                  disabled={image.is_primary}
                >
                  {image.is_primary ? "★ Головне фото" : "☆ Зробити головним"}
                </button>
              </div>
            </article>
          ))}
          {gallery.length < MAX_GALLERY_IMAGES && (
            <label className="admin-gallery-add">
              <span className="admin-gallery-add-icon">＋</span>
              <strong>Додати фото</strong>
              <small>PNG, JPEG, WebP · до 5 МБ</small>
              <input type="file" accept="image/*" multiple onChange={addImages} />
            </label>
          )}
        </div>
      </section>

      <div className="admin-form-actions">
        <button type="button" className="admin-button admin-button--quiet" onClick={onCancel}>Скасувати</button>
        <button type="submit" className="admin-button admin-button--primary" disabled={isSaving || !categories.length}>
          {isSaving ? "Збереження…" : product ? "Зберегти зміни" : "Створити товар"}
        </button>
      </div>
    </form>
  );
}
