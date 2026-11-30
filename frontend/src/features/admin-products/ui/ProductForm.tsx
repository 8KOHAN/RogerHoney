import { useEffect, useState, type FormEvent } from "react";
import type { Category } from "../../../entities/category/model/types";
import type { Product, ProductInput } from "../../../entities/product/model/types";

type ProductFormProps = {
  product: Product | null;
  categories: Category[];
  isSaving: boolean;
  onCancel: () => void;
  onSave: (input: ProductInput, productId?: number) => Promise<unknown>;
};

export function ProductForm({ product, categories, isSaving, onCancel, onSave }: ProductFormProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [clearImage, setClearImage] = useState(false);
  const [localError, setLocalError] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    setName(product?.name ?? "");
    setDescription(product?.description ?? "");
    setPrice(product?.price ?? "");
    setCategory(String(product?.category ?? categories[0]?.id ?? ""));
    setImage(null);
    setClearImage(false);
    setLocalError("");
  }, [product, categories]);

  useEffect(() => {
    if (!image) {
      setPreviewUrl("");
      return;
    }
    const objectUrl = URL.createObjectURL(image);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [image]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError("");
    if (!categories.length) {
      setLocalError("Спочатку створіть хоча б одну категорію.");
      return;
    }
    try {
      await onSave({
        name: name.trim(),
        description: description.trim(),
        price: price.trim(),
        category: Number(category),
        image,
        clear_image: clearImage,
      }, product?.id);
      onCancel();
    } catch (error) {
      setLocalError(error instanceof Error ? error.message : "Не вдалося зберегти товар.");
    }
  };

  const currentImage = previewUrl || (!clearImage ? product?.image_url : "") || "";

  return (
    <form className="admin-form" onSubmit={(event) => void handleSubmit(event)}>
      <div className="admin-form-heading">
        <div>
          <span className="admin-kicker">КАТАЛОГ / ТОВАР</span>
          <h3>{product ? "Редагувати товар" : "Новий товар"}</h3>
        </div>
        <button
          type="button"
          className="admin-icon-button"
          onClick={onCancel}
          aria-label="Закрити форму"
        >×</button>
      </div>
      {
        localError && (
          <p className="admin-alert" role="alert">{localError}</p>
        )
      }
      <label className="admin-field">
        <span>Назва товару *</span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={150}
          required
        />
      </label>
      <div className="admin-form-grid">
        <label className="admin-field">
          <span>Ціна, ₴ *</span>
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            required
          />
        </label>
        <label className="admin-field">
          <span>Категорія *</span>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            required
            disabled={!categories.length}
          >
            <option value="" disabled>Оберіть категорію</option>
            {
              categories.map((item) => (
                <option value={item.id} key={item.id}>{item.name}</option>
              ))
            }
          </select>
        </label>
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
      <div className="admin-field">
        <span>Зображення товару</span>
        <div className="admin-image-picker">
          {
            currentImage ?
              <img src={currentImage} alt="Попередній перегляд товару" />
              :
              <div className="admin-image-placeholder">Зображення<br />не вибрано</div>
          }
          <div>
            <label className="admin-upload-button">
              Обрати файл
              <input
                type="file"
                accept="image/*"
                onChange={(event) => {
                  setImage(event.target.files?.[0] ?? null);
                  setClearImage(false);
                }}
              />
            </label>
            <small>PNG, JPEG, WebP. До 5 МБ. Файл завантажиться на сервер.</small>
            {
              product?.image_url && (
                <label className="admin-checkbox">
                  <input
                    type="checkbox"
                    checked={clearImage}
                    onChange={(event) => {
                      setClearImage(event.target.checked);
                      if (event.target.checked) setImage(null);
                    }}
                  />
                  {" "}
                  Видалити поточне зображення
                </label>
              )
            }
          </div>
        </div>
      </div>
      <div className="admin-form-actions">
        <button type="button" className="admin-button admin-button--quiet" onClick={onCancel}>Скасувати</button>
        <button
          type="submit"
          className="admin-button admin-button--primary"
          disabled={isSaving || !categories.length}
        >{isSaving ? "Збереження…" : product ? "Зберегти зміни" : "Створити товар"}</button>
      </div>
    </form>
  );
}
