import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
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
      setFormError(error instanceof Error ? error.message : t("adminCategories.saveError"));
    }
  };
  const remove = async (category: Category) => {
    if (!window.confirm(t("adminCategories.removeConfirm", { name: category.name }))) return;
    try { await onDelete(category.id); } catch { /* The API error is displayed in the panel. */ }
  };

  return (
    <section className="admin-section-panel">
      <div className="admin-page-heading">
        <div>
          <span className="admin-kicker">{t("adminCategories.kicker")}</span>
          <h1>{t("adminCategories.title")}<span>.</span></h1>
          <p>{t("adminCategories.description")}</p>
        </div>
        <button
          type="button"
          className="admin-button admin-button--primary"
          onClick={() => openForm(null)}
        >
          ＋ {t("adminCategories.add")}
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
                <span className="admin-kicker">{t("adminCategories.formKicker")}</span>
                <h3>{editing ? t("adminCategories.editTitle") : t("adminCategories.newTitle")}</h3>
              </div>
              <button
                type="button"
                className="admin-icon-button"
                onClick={closeForm}
                aria-label={t("adminCategories.close")}
              >×</button>
            </div>
            {
              formError && (
                <p className="admin-alert" role="alert">{formError}</p>
              )
            }
            <label className="admin-field">
              <span>{t("adminCategories.name")} *</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={100}
                required
              />
            </label>
            <label className="admin-field">
              <span>{t("adminCategories.slug")}</span>
              <input
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                placeholder="natural-honey"
                maxLength={100}
              />
            </label>
            <label className="admin-field">
              <span>{t("adminCategories.descriptionLabel")}</span>
              <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} />
            </label>
            <label className="admin-field">
              <span>{t("adminCategories.parent")}</span>
              <select value={parent} onChange={(event) => setParent(event.target.value)}>
                <option value="null">{t("common.noParent")}</option>
                {
                  categories.filter((item) => item.id !== editing?.id).map((item) => (
                    <option value={item.id} key={item.id}>{item.name}</option>
                  ))
                }
              </select>
            </label>
            <div className="admin-form-actions">
              <button type="button" className="admin-button admin-button--quiet" onClick={closeForm}> {t("common.cancel")}</button>
              <button
                type="submit"
                className="admin-button admin-button--primary"
                disabled={isSaving}
              >
                {isSaving ? t("adminCategories.saving") : t("adminCategories.save")}
              </button>
            </div>
          </form>
        )
      }
      <div className="admin-category-grid">
        {
          isLoading ?
            <div className="admin-empty-state">{t("adminCategories.loading")}</div>
            : categories.length === 0 ?
              <div className="admin-empty-state">
                <strong>{t("adminCategories.emptyTitle")}</strong>
                <span>{t("adminCategories.emptyBody")}</span>
              </div>
              : categories.map((category, index) =>
                <article className="admin-category-card" key={category.id}>
                  <span className="admin-category-index">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h3>{category.name}</h3>
                    <p>{category.description || t("common.noDescription")}</p>
                    <small>/{category.slug}</small>
                    {
                      category.parent !== null && (
                        <small>{t("adminCategories.parentLabel", { name: categories.find((item) => item.id === category.parent)?.name ?? t("adminCategories.unknownParent") })}</small>
                      )
                    }
                  </div>
                  <div className="admin-row-actions">
                    <button type="button" onClick={() => openForm(category)}> {t("common.edit")}</button>
                    <button type="button" className="is-danger" onClick={() => void remove(category)}> {t("common.delete")}</button>
                  </div>
                </article>
              )
        }
      </div>
    </section>
  );
}
