import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { Category, CategoryInput, CategoryTranslationInput } from "../../../entities/category/model/types";
import { useCatalogLanguages } from "../../../entities/catalog/model/useCatalogLanguages";
import { CatalogTranslationEditor, type TranslationCompletionStatus } from "../../../shared/ui/catalog-translation-editor/CatalogTranslationEditor";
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
  const [searchParams, setSearchParams] = useSearchParams();
  const catalogLanguages = useCatalogLanguages();
  const primaryLanguageCode = catalogLanguages.find((language) => language.is_default)?.code
    ?? catalogLanguages.find((language) => language.code === "uk")?.code
    ?? "uk";
  const [editing, setEditing] = useState<Category | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [translations, setTranslations] = useState<Record<string, { name?: string }>>({ uk: { name: "" } });
  const [selectedLanguage, setSelectedLanguage] = useState("uk");
  const [initialLanguageCode, setInitialLanguageCode] = useState<string | undefined>();
  const [slug, setSlug] = useState("");
  const [parent, setParent] = useState("null");
  const [formError, setFormError] = useState("");
  const [focusNotice, setFocusNotice] = useState("");

  const updateTranslation = (languageCode: string, value: string) => {
    setTranslations((current) => ({
      ...current,
      [languageCode]: { ...current[languageCode], name: value },
    }));
  };

  const getTranslationStatus = (languageCode: string): TranslationCompletionStatus =>
    translations[languageCode]?.name?.trim() ? "complete" : "empty";

  const openForm = useCallback((category: Category | null, requestedLanguageCode?: string) => {
    const initialTranslations: Record<string, { name?: string }> = Object.fromEntries(
      (category?.translations ?? []).map((translation) => [
        translation.language,
        { name: translation.name },
      ]),
    );
    const defaultTranslation: { name?: string } = initialTranslations[primaryLanguageCode] ?? {};
    initialTranslations[primaryLanguageCode] = {
      ...defaultTranslation,
      name: defaultTranslation.name ?? category?.name ?? "",
    };
    setEditing(category);
    setTranslations(initialTranslations);
    setInitialLanguageCode(requestedLanguageCode);
    setSelectedLanguage(catalogLanguages.some((language) => language.code === requestedLanguageCode)
      ? requestedLanguageCode ?? primaryLanguageCode
      : primaryLanguageCode);
    setSlug(category?.slug ?? "");
    setParent(category?.parent == null ? "null" : String(category.parent));
    setFormError("");
    setFocusNotice("");
    setFormOpen(true);
    onClearError();
  }, [catalogLanguages, onClearError, primaryLanguageCode]);

  useEffect(() => {
    const focusCategory = searchParams.get("focusCategory");
    if (!focusCategory || isLoading) return;

    const categoryId = Number(focusCategory);
    const languageCode = searchParams.get("language") ?? undefined;
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("focusProduct");
    nextParams.delete("focusCategory");
    nextParams.delete("language");
    setSearchParams(nextParams, { replace: true });

    if (!Number.isSafeInteger(categoryId) || categoryId <= 0) return;
    const category = categories.find((item) => item.id === categoryId);
    if (category) {
      openForm(category, languageCode);
    } else {
      setFocusNotice(t("adminCatalogTranslationAudit.focusTargetMissing"));
    }
  }, [categories, isLoading, openForm, searchParams, setSearchParams, t]);

  useEffect(() => {
    if (!formOpen) return;

    setTranslations((current) => {
      const existingPrimary: { name?: string } = current[primaryLanguageCode] ?? {};
      if (existingPrimary?.name !== undefined) return current;
      return {
        ...current,
        [primaryLanguageCode]: {
          name: editing?.translations?.find((translation) => translation.language === primaryLanguageCode)?.name
            ?? editing?.name
            ?? "",
        },
      };
    });
    setSelectedLanguage((current) => {
      if (initialLanguageCode && catalogLanguages.some((language) => language.code === initialLanguageCode)) {
        return initialLanguageCode;
      }
      return catalogLanguages.some((language) => language.code === current) ? current : primaryLanguageCode;
    });
  }, [catalogLanguages, editing, formOpen, initialLanguageCode, primaryLanguageCode]);

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    const primaryName = translations[primaryLanguageCode]?.name?.trim() ?? "";
    if (!primaryName) {
      setSelectedLanguage(primaryLanguageCode);
      setFormError(t("adminTranslations.primaryCategoryRequired"));
      return;
    }

    const translationCodes = new Set([
      ...catalogLanguages.map((language) => language.code),
      primaryLanguageCode,
    ]);
    const existingTranslationCodes = new Set(
      (editing?.translations ?? []).map((translation) => translation.language),
    );
    const translationsPayload: CategoryTranslationInput[] = [...translationCodes].flatMap((languageCode) => {
      const name = translations[languageCode]?.name?.trim() ?? "";
      if (name) return [{ language: languageCode, name }];

      // Clearing an existing optional translation removes that translation row.
      if (languageCode !== primaryLanguageCode && existingTranslationCodes.has(languageCode)) {
        return [{ language: languageCode, delete: true }];
      }

      return [];
    });

    try {
      await onSave(
        {
          slug: slug.trim(),
          parent: parent === "null" ? null : Number(parent),
          translations: translationsPayload,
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
      {focusNotice && <div className="admin-notice" role="status">{focusNotice}</div>}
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
            <CatalogTranslationEditor
              title={t("adminTranslations.categoryTitle")}
              description={t("adminTranslations.categoryDescription")}
              languages={catalogLanguages}
              selectedLanguage={selectedLanguage}
              onLanguageChange={setSelectedLanguage}
              getStatus={getTranslationStatus}
            >
              <label className="admin-field">
                <span>{t("adminCategories.name")}{selectedLanguage === primaryLanguageCode ? " *" : ""}</span>
                <input
                  value={translations[selectedLanguage]?.name ?? ""}
                  onChange={(event) => updateTranslation(selectedLanguage, event.target.value)}
                  maxLength={100}
                  required={selectedLanguage === primaryLanguageCode}
                />
              </label>
            </CatalogTranslationEditor>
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
