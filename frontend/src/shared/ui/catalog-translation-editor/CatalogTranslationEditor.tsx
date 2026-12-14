import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { DropdownSelect, type DropdownSelectOption } from "../dropdown-select/DropdownSelect";
import "./CatalogTranslationEditor.css";

export type TranslationCompletionStatus = "complete" | "empty" | "partial";

export interface TranslationLanguageOption {
  code: string;
  name: string;
  native_name: string;
  is_default?: boolean;
  sort_order?: number;
}

type CatalogTranslationEditorProps = {
  title: string;
  description: string;
  languageLabel?: string;
  languages: readonly TranslationLanguageOption[];
  selectedLanguage: string;
  onLanguageChange: (languageCode: string) => void;
  getStatus: (languageCode: string) => TranslationCompletionStatus;
  children: ReactNode;
};

export function CatalogTranslationEditor({
  title,
  description,
  languageLabel,
  languages,
  selectedLanguage,
  onLanguageChange,
  getStatus,
  children,
}: CatalogTranslationEditorProps) {
  const { t } = useTranslation();
  const generatedId = useId().replace(/:/g, "");
  const languageLabelId = `catalog-translation-language-${generatedId}`;
  const activeStatus = getStatus(selectedLanguage);

  const options: DropdownSelectOption<string>[] = languages.map((language) => {
    const status = getStatus(language.code);
    const isComplete = status === "complete";
    const statusText = status === "empty"
      ? t("adminTranslations.statusMissing")
      : status === "partial"
        ? t("adminTranslations.statusPartial")
        : "";
    const displayName = language.native_name || language.name || language.code.toUpperCase();
    const optionClass = isComplete ? "" : "catalog-translation-option--incomplete";

    return {
      value: language.code,
      className: optionClass,
      label: (
        <span className={`catalog-translation-option${isComplete ? " is-complete" : " is-incomplete"}`}>
          <span className="catalog-translation-option__main">
            <span className="catalog-translation-option__name">{displayName}</span>
            <small className="catalog-translation-option__code">{language.code.toUpperCase()}</small>
          </span>
          {statusText && <small className="catalog-translation-option__status">{statusText}</small>}
        </span>
      ),
      triggerLabel: (
        <span className={`catalog-translation-trigger${isComplete ? " is-complete" : " is-incomplete"}`}>
          <span className="catalog-translation-trigger__name">{displayName} ({language.code.toUpperCase()})</span>
          {statusText && <small className="catalog-translation-trigger__status">{statusText}</small>}
        </span>
      ),
    };
  });

  return (
    <section className="catalog-translation-editor">
      <header className="catalog-translation-editor__heading">
        <div>
          <h4>{title}</h4>
          <p>{description}</p>
        </div>
      </header>

      <div className="catalog-translation-editor__language-field">
        <span className="catalog-translation-editor__label" id={languageLabelId}>
          {languageLabel ?? t("adminTranslations.languageLabel")}
        </span>
        <DropdownSelect
          className="catalog-translation-select"
          triggerClassName={activeStatus === "complete"
            ? "catalog-translation-select__trigger--complete"
            : "catalog-translation-select__trigger--incomplete"}
          options={options}
          value={selectedLanguage}
          onChange={(value) => onLanguageChange(String(value ?? ""))}
          placeholder={t("adminTranslations.chooseLanguage")}
          ariaLabelledBy={languageLabelId}
          disabled={languages.length === 0}
        />
      </div>

      <div className="catalog-translation-editor__fields">{children}</div>
    </section>
  );
}
