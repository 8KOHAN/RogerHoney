import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  getCatalogTranslationAudit,
  type CatalogAuditEntityType,
  type CatalogAuditMissingField,
  type CatalogTranslationAuditItem,
  type CatalogTranslationAuditReport,
} from "../../../entities/catalog/api/catalogTranslationAuditApi";
import { readableApiError } from "../../../shared/api/client";
import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { DropdownSelect, type DropdownSelectOption } from "../../../shared/ui/dropdown-select/DropdownSelect";
import "./CatalogTranslationAudit.css";

type EntityFilter = "all" | CatalogAuditEntityType;
type FieldFilter = "all" | CatalogAuditMissingField;

export function CatalogTranslationAudit() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [report, setReport] = useState<CatalogTranslationAuditReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState<EntityFilter>("all");
  const [languageFilter, setLanguageFilter] = useState("all");
  const [fieldFilter, setFieldFilter] = useState<FieldFilter>("all");

  const loadReport = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    setError("");

    try {
      setReport(await getCatalogTranslationAudit());
    } catch (requestError) {
      setError(readableApiError(requestError));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const filteredItems = useMemo(() => {
    if (!report) return [];
    const query = search.trim().toLocaleLowerCase();

    return report.items.filter((item) => {
      if (entityFilter !== "all" && item.entity_type !== entityFilter) return false;
      if (languageFilter !== "all" && item.language_code !== languageFilter) return false;
      if (fieldFilter !== "all" && !item.missing_fields.includes(fieldFilter)) return false;
      if (!query) return true;

      const searchableText = [
        item.entity_name,
        item.slug ?? "",
        String(item.entity_id),
        item.language_code,
        item.language_name,
        item.language_native_name,
      ].join(" ").toLocaleLowerCase();
      return searchableText.includes(query);
    });
  }, [report, search, entityFilter, languageFilter, fieldFilter]);

  const openEditor = (item: CatalogTranslationAuditItem) => {
    const tab = item.entity_type === "product" ? "products" : "categories";
    const focusParameter = item.entity_type === "product" ? "focusProduct" : "focusCategory";
    navigate(`/admin/?tab=${tab}&${focusParameter}=${item.entity_id}&language=${encodeURIComponent(item.language_code)}`);
  };

  const summary = report?.summary;
  const entityFilterOptions: DropdownSelectOption<EntityFilter>[] = [
    { value: "all", label: t("adminCatalogTranslationAudit.allEntities") },
    { value: "product", label: t("adminCatalogTranslationAudit.products") },
    { value: "category", label: t("adminCatalogTranslationAudit.categories") },
  ];
  const languageFilterOptions: DropdownSelectOption<string>[] = [
    { value: "all", label: t("adminCatalogTranslationAudit.allLanguages") },
    ...(report?.languages ?? []).map((language) => ({
      value: language.code,
      label: `${language.native_name || language.name} · ${language.code.toUpperCase()}`,
    })),
  ];
  const fieldFilterOptions: DropdownSelectOption<FieldFilter>[] = [
    { value: "all", label: t("adminCatalogTranslationAudit.allMissingFields") },
    { value: "name", label: t("adminCatalogTranslationAudit.nameField") },
    { value: "description", label: t("adminCatalogTranslationAudit.descriptionField") },
  ];

  return (
    <section className="catalog-translation-audit admin-section-panel">
      <header className="admin-page-heading catalog-translation-audit__heading">
        <div>
          <span className="admin-kicker">{t("adminCatalogTranslationAudit.kicker")}</span>
          <h1>{t("adminCatalogTranslationAudit.title")}<span>.</span></h1>
          <p>{t("adminCatalogTranslationAudit.description")}</p>
        </div>
        <button
          type="button"
          className="admin-button admin-button--quiet catalog-translation-audit__refresh"
          onClick={() => void loadReport(true)}
          disabled={isLoading || isRefreshing}
          aria-busy={isRefreshing}
        >
          <span className={`catalog-translation-audit__refresh-icon${isRefreshing ? " is-spinning" : ""}`} aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M20 7v5h-5M4 17v-5h5" />
              <path d="M5.7 9a7 7 0 0 1 11.8-2L20 12M4 12l2.5 5a7 7 0 0 0 11.8-2" />
            </svg>
          </span>
          <span className="catalog-translation-audit__refresh-text">
            {isRefreshing ? t("adminCatalogTranslationAudit.refreshing") : t("adminCatalogTranslationAudit.refresh")}
          </span>
          <span className="catalog-translation-audit__refresh-indicator" aria-hidden="true" />
        </button>
      </header>

      {error && (
        <div className="admin-alert" role="alert">
          <strong>{t("adminCatalogTranslationAudit.loadError")}</strong>
          <span>{error}</span>
          <button type="button" onClick={() => void loadReport(true)}>{t("adminCatalogTranslationAudit.tryAgain")}</button>
        </div>
      )}

      {isLoading && !report ? (
        <div className="admin-empty-state catalog-translation-audit__loading" role="status">
          <span className="catalog-translation-audit__loader" aria-hidden="true" />
          <strong>{t("adminCatalogTranslationAudit.loading")}</strong>
        </div>
      ) : report && (
        <>
          <div className="catalog-translation-audit__stats">
            <article className="catalog-translation-audit__stat catalog-translation-audit__stat--completion">
              <div className="catalog-translation-audit__stat-top">
                <span className="catalog-translation-audit__stat-label">{t("adminCatalogTranslationAudit.completion")}</span>
                <span className="catalog-translation-audit__stat-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="8.5" />
                    <path d="m8.4 12.2 2.3 2.3 4.9-5" />
                    <path d="M12 2v1.5M22 12h-1.5" />
                  </svg>
                </span>
              </div>
              <strong className="catalog-translation-audit__stat-value">{summary?.completion_percentage ?? 0}<small>%</small></strong>
              <div className="catalog-translation-audit__progress" role="progressbar" aria-label={t("adminCatalogTranslationAudit.completion")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={summary?.completion_percentage ?? 0}>
                <span style={{ width: `${summary?.completion_percentage ?? 0}%` }} />
              </div>
              <small className="catalog-translation-audit__stat-caption">{t("adminCatalogTranslationAudit.fieldsComplete", { complete: (summary?.required_fields ?? 0) - (summary?.missing_fields ?? 0), total: summary?.required_fields ?? 0 })}</small>
            </article>

            <article className={`catalog-translation-audit__stat catalog-translation-audit__stat--missing ${summary?.missing_fields === 0 ? "is-clear" : "is-warning"}`}>
              <div className="catalog-translation-audit__stat-top">
                <span className="catalog-translation-audit__stat-label">{t("adminCatalogTranslationAudit.missingFields")}</span>
                <span className="catalog-translation-audit__stat-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M6.5 3.5h7l4 4v13h-11z" />
                    <path d="M13.5 3.8v4h4M10 12h4M12 10v4" />
                  </svg>
                </span>
              </div>
              <strong className="catalog-translation-audit__stat-value">{summary?.missing_fields ?? 0}</strong>
              <small className="catalog-translation-audit__stat-caption">{t("adminCatalogTranslationAudit.missingFieldsHint")}</small>
            </article>

            <article className={`catalog-translation-audit__stat catalog-translation-audit__stat--entries ${summary?.incomplete_translations === 0 ? "is-clear" : "is-warning"}`}>
              <div className="catalog-translation-audit__stat-top">
                <span className="catalog-translation-audit__stat-label">{t("adminCatalogTranslationAudit.incompleteEntries")}</span>
                <span className="catalog-translation-audit__stat-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <rect x="5" y="4" width="14" height="17" rx="2" />
                    <path d="M9 4.5V3h6v1.5M8.5 10h7M8.5 14h7M8.5 18h4" />
                  </svg>
                </span>
              </div>
              <strong className="catalog-translation-audit__stat-value">{summary?.incomplete_translations ?? 0}</strong>
              <small className="catalog-translation-audit__stat-caption">{t("adminCatalogTranslationAudit.entriesHint", { count: summary?.checked_translations ?? 0 })}</small>
            </article>

            <article className="catalog-translation-audit__stat catalog-translation-audit__stat--languages">
              <div className="catalog-translation-audit__stat-top">
                <span className="catalog-translation-audit__stat-label">{t("adminCatalogTranslationAudit.languagesChecked")}</span>
                <span className="catalog-translation-audit__stat-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M3.5 5.5A2.5 2.5 0 0 1 6 3h14.5v16H6a2.5 2.5 0 0 0-2.5 2.5z" />
                    <path d="M3.5 5.5V21.5A2.5 2.5 0 0 1 6 19h14.5M8 7.5h8M8 11h5M8 14.5h8" />
                  </svg>
                </span>
              </div>
              <strong className="catalog-translation-audit__stat-value">{summary?.languages_count ?? 0}</strong>
              <small className="catalog-translation-audit__stat-caption">{t("adminCatalogTranslationAudit.catalogContents", { products: summary?.products_count ?? 0, categories: summary?.categories_count ?? 0 })}</small>
            </article>
          </div>

          <section className="catalog-translation-audit__languages" aria-labelledby="catalog-translation-audit-languages">
            <div className="catalog-translation-audit__section-heading catalog-translation-audit__section-heading--languages">
              <div>
                <span className="catalog-translation-audit__section-kicker">
                  <span aria-hidden="true" />
                  {t("adminCatalogTranslationAudit.languageBreakdownLabel")}
                </span>
                <h2 id="catalog-translation-audit-languages">{t("adminCatalogTranslationAudit.languageBreakdown")}</h2>
              </div>
              <div className="catalog-translation-audit__section-note">
                <span aria-hidden="true">◎</span>
                <span>{t("adminCatalogTranslationAudit.activeLanguagesOnly")}</span>
              </div>
            </div>
            <div className="catalog-translation-audit__language-grid">
              {report.languages.map((language) => {
                const isComplete = language.missing_fields === 0;
                return (
                  <article
                    className={`catalog-translation-audit__language-card${isComplete ? " catalog-translation-audit__language-card--complete" : " catalog-translation-audit__language-card--incomplete"}`}
                    key={language.code}
                  >
                    <div className="catalog-translation-audit__language-heading">
                      <div className="catalog-translation-audit__language-identity">
                        <span className="catalog-translation-audit__language-code">{language.code.toUpperCase()}</span>
                        <div className="catalog-translation-audit__language-copy">
                          <strong>{language.native_name || language.name}</strong>
                          {language.is_default && (
                            <span className="catalog-translation-audit__default-badge">
                              <svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="m2.2 6.2 2.3 2.1 5.1-5" /></svg>
                              {t("adminCatalogTranslationAudit.defaultLanguage")}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className={`catalog-translation-audit__language-percentage${isComplete ? " is-complete" : " is-incomplete"}`}>
                        {isComplete && <span aria-hidden="true">✓</span>}
                        {language.completion_percentage}<small>%</small>
                      </span>
                    </div>
                    <div className="catalog-translation-audit__progress" role="progressbar" aria-label={t("adminCatalogTranslationAudit.languageCompletion", { language: language.native_name || language.name })} aria-valuemin={0} aria-valuemax={100} aria-valuenow={language.completion_percentage}>
                      <span style={{ width: `${language.completion_percentage}%` }} />
                    </div>
                    <dl className="catalog-translation-audit__language-metrics">
                      <div className={language.missing_product_names === 0 ? "is-complete" : "has-missing"}>
                        <dt>{t("adminCatalogTranslationAudit.productNamesMissing")}</dt>
                        <dd>{language.missing_product_names}</dd>
                      </div>
                      <div className={language.missing_product_descriptions === 0 ? "is-complete" : "has-missing"}>
                        <dt>{t("adminCatalogTranslationAudit.productDescriptionsMissing")}</dt>
                        <dd>{language.missing_product_descriptions}</dd>
                      </div>
                      <div className={language.missing_category_names === 0 ? "is-complete" : "has-missing"}>
                        <dt>{t("adminCatalogTranslationAudit.categoryNamesMissing")}</dt>
                        <dd>{language.missing_category_names}</dd>
                      </div>
                    </dl>
                  </article>
                );
              })}
              {report.languages.length === 0 && (
                <div className="admin-empty-state">{t("adminCatalogTranslationAudit.noLanguages")}</div>
              )}
            </div>
          </section>

          <section className="catalog-translation-audit__results" aria-labelledby="catalog-translation-audit-results">
            <div className="catalog-translation-audit__section-heading">
              <div>
                <span className="admin-kicker">{t("adminCatalogTranslationAudit.resultsLabel")}</span>
                <h2 id="catalog-translation-audit-results">{t("adminCatalogTranslationAudit.resultsTitle")}</h2>
                <p>{t("adminCatalogTranslationAudit.resultsDescription")}</p>
              </div>
              <span className="catalog-translation-audit__result-count">{t("adminCatalogTranslationAudit.resultCount", { count: filteredItems.length })}</span>
            </div>

            <div className="catalog-translation-audit__filters">
              <label className="catalog-translation-audit__search">
                <span>{t("adminCatalogTranslationAudit.searchLabel")}</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("adminCatalogTranslationAudit.searchPlaceholder")}
                />
              </label>
              <div className="catalog-translation-audit__filter">
                <span id="catalog-audit-entity-filter-label">{t("adminCatalogTranslationAudit.entityFilter")}</span>
                <DropdownSelect<EntityFilter>
                  className="catalog-translation-audit__select"
                  triggerClassName="catalog-translation-audit__select-trigger"
                  menuClassName="catalog-translation-audit__select-menu"
                  optionClassName="catalog-translation-audit__select-option"
                  options={entityFilterOptions}
                  value={entityFilter}
                  onChange={setEntityFilter}
                  ariaLabelledBy="catalog-audit-entity-filter-label"
                />
              </div>
              <div className="catalog-translation-audit__filter">
                <span id="catalog-audit-language-filter-label">{t("adminCatalogTranslationAudit.languageFilter")}</span>
                <DropdownSelect
                  className="catalog-translation-audit__select"
                  triggerClassName="catalog-translation-audit__select-trigger"
                  menuClassName="catalog-translation-audit__select-menu"
                  optionClassName="catalog-translation-audit__select-option"
                  options={languageFilterOptions}
                  value={languageFilter}
                  onChange={(value) => setLanguageFilter(String(value ?? "all"))}
                  ariaLabelledBy="catalog-audit-language-filter-label"
                />
              </div>
              <div className="catalog-translation-audit__filter">
                <span id="catalog-audit-field-filter-label">{t("adminCatalogTranslationAudit.missingFieldFilter")}</span>
                <DropdownSelect<FieldFilter>
                  className="catalog-translation-audit__select"
                  triggerClassName="catalog-translation-audit__select-trigger"
                  menuClassName="catalog-translation-audit__select-menu"
                  optionClassName="catalog-translation-audit__select-option"
                  options={fieldFilterOptions}
                  value={fieldFilter}
                  onChange={setFieldFilter}
                  ariaLabelledBy="catalog-audit-field-filter-label"
                />
              </div>
            </div>

            {report.languages.length === 0 ? (
              <div className="catalog-translation-audit__empty catalog-translation-audit__empty--filtered">
                <h3>{t("adminCatalogTranslationAudit.noLanguages")}</h3>
              </div>
            ) : filteredItems.length > 0 ? (
              <div className="catalog-translation-audit__item-list">
                {filteredItems.map((item) => (
                  <article className="catalog-translation-audit__item" key={item.id}>
                    <div className="catalog-translation-audit__item-main">
                      <div className="catalog-translation-audit__item-meta">
                        <span className={`catalog-translation-audit__entity-type is-${item.entity_type}`}>
                          {item.entity_type === "product" ? t("adminCatalogTranslationAudit.product") : t("adminCatalogTranslationAudit.category")}
                        </span>
                        <span>#{item.entity_id}</span>
                        <span className="catalog-translation-audit__language-pill">{item.language_native_name} · {item.language_code.toUpperCase()}</span>
                        {!item.translation_exists && <span className="catalog-translation-audit__missing-record">{t("adminCatalogTranslationAudit.translationRecordMissing")}</span>}
                      </div>
                      <h3>{item.entity_name}</h3>
                      {item.slug && <code>/{item.slug}</code>}
                      <div className="catalog-translation-audit__missing-fields">
                        <span>{t("adminCatalogTranslationAudit.missingFieldLabel")}</span>
                        {item.missing_fields.map((field) => (
                          <span className="catalog-translation-audit__field-chip" key={field}>
                            {field === "name" ? t("adminCatalogTranslationAudit.nameField") : t("adminCatalogTranslationAudit.descriptionField")}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button type="button" className="admin-button admin-button--quiet" onClick={() => openEditor(item)}>
                      {t("adminCatalogTranslationAudit.openEditor")}
                      <ArrowIcon direction="up-right" />
                    </button>
                  </article>
                ))}
              </div>
            ) : report.items.length === 0 ? (
              <div className="catalog-translation-audit__empty">
                <span aria-hidden="true">✓</span>
                <h3>{t("adminCatalogTranslationAudit.allCompleteTitle")}</h3>
                <p>{t("adminCatalogTranslationAudit.allCompleteDescription")}</p>
              </div>
            ) : (
              <div className="catalog-translation-audit__empty catalog-translation-audit__empty--filtered">
                <h3>{t("adminCatalogTranslationAudit.noResultsTitle")}</h3>
                <p>{t("adminCatalogTranslationAudit.noResultsDescription")}</p>
                <button type="button" className="admin-button admin-button--quiet" onClick={() => {
                  setSearch("");
                  setEntityFilter("all");
                  setLanguageFilter("all");
                  setFieldFilter("all");
                }}>{t("adminCatalogTranslationAudit.clearFilters")}</button>
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}
