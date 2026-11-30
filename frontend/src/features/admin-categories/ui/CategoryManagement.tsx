import { useState, type FormEvent } from "react";
import type { Category, CategoryInput } from "../../../entities/category/model/types";
import "./CategoryManagement.css";

type Props = {
  categories: Category[];
  isLoading: boolean;
  isSaving: boolean;
  error: string;
  onClearError: () => void;
  onSave: (input: CategoryInput, id?: number) => Promise<unknown>;
  onDelete: (id: number) => Promise<void>;
};

export function CategoryManagement({ categories, isLoading, isSaving, error, onClearError, onSave, onDelete }: Props) {
  const [editing, setEditing] = useState<Category | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [parent, setParent] = useState("null");
  const [formError, setFormError] = useState("");

  const openForm = (category: Category | null) => {
    setEditing(category);
    setName(category?.name ?? "");
    setSlug(category?.slug ?? "");
    setDescription(category?.description ?? "");
    setParent(category?.parent == null ? "null" : String(category.parent));
    setFormError("");
    setFormOpen(true);
    onClearError();
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    try {
      await onSave(
        {
          name: name.trim(),
          slug: slug.trim(),
          description: description.trim(),
          parent: parent === "null" ? null : Number(parent),
        },
        editing?.id,
      );
      closeForm();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Не вдалося зберегти категорію.");
    }
  };
  const remove = async (category: Category) => {
    if (!window.confirm(`Видалити категорію «${category.name}»?`)) return;
    try { await onDelete(category.id); } catch { /* The API error is displayed in the panel. */ }
  };

  return (
    <section className="admin-section-panel">
      <div className="admin-page-heading">
        <div>
          <span className="admin-kicker">СТРУКТУРА КАТАЛОГУ</span>
          <h1>Категорії<span>.</span></h1>
          <p>Побудуйте зрозумілу структуру каталогу та об'єднуйте споріднені товари.</p>
        </div>
        <button
          type="button"
          className="admin-button admin-button--primary"
          onClick={() => openForm(null)}
        >
          ＋ Додати категорію
        </button>
      </div>
      {
        error && (
          <div className="admin-alert" role="alert">{error}</div>
        )
      }
      {
        formOpen && (
          <form className="admin-form" onSubmit={(event) => void submit(event)}>
            <div className="admin-form-heading">
              <div>
                <span className="admin-kicker">КАТАЛОГ / КАТЕГОРІЯ</span>
                <h3>{editing ? "Редагувати категорію" : "Нова категорія"}</h3>
              </div>
              <button
                type="button"
                className="admin-icon-button"
                onClick={closeForm}
                aria-label="Закрити форму"
              >×</button>
            </div>
            {
              formError && (
                <p className="admin-alert" role="alert">{formError}</p>
              )
            }
            <label className="admin-field">
              <span>Назва *</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={100}
                required
              />
            </label>
            <label className="admin-field">
              <span>Slug (URL, необов'язково)</span>
              <input
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                placeholder="natural-honey"
                maxLength={100}
              />
            </label>
            <label className="admin-field">
              <span>Опис</span>
              <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} />
            </label>
            <label className="admin-field">
              <span>Батьківська категорія</span>
              <select value={parent} onChange={(event) => setParent(event.target.value)}>
                <option value="null">Без батьківської категорії</option>
                {
                  categories.filter((item) => item.id !== editing?.id).map((item) => (
                    <option value={item.id} key={item.id}>{item.name}</option>
                  ))
                }
              </select>
            </label>
            <div className="admin-form-actions">
              <button type="button" className="admin-button admin-button--quiet" onClick={closeForm}>Скасувати</button>
              <button
                type="submit"
                className="admin-button admin-button--primary"
                disabled={isSaving}
              >
                {isSaving ? "Збереження…" : "Зберегти категорію"}
              </button>
            </div>
          </form>
        )
      }
      <div className="admin-category-grid">
        {
          isLoading ?
            <div className="admin-empty-state">Завантажуємо категорії…</div>
            : categories.length === 0 ?
              <div className="admin-empty-state">
                <strong>Категорій ще немає.</strong>
                <span>Створіть категорію перед додаванням товарів.</span>
              </div>
              : categories.map((category, index) =>
                <article className="admin-category-card" key={category.id}>
                  <span className="admin-category-index">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h3>{category.name}</h3>
                    <p>{category.description || "Опис не додано."}</p>
                    <small>/{category.slug}</small>
                    {
                      category.parent !== null && (
                        <small>Батьківська: {categories.find((item) => item.id === category.parent)?.name ?? "невідома"}</small>
                      )
                    }
                  </div>
                  <div className="admin-row-actions">
                    <button type="button" onClick={() => openForm(category)}>Редагувати</button>
                    <button type="button" className="is-danger" onClick={() => void remove(category)}>Видалити</button>
                  </div>
                </article>
              )
        }
      </div>
    </section>
  );
}
