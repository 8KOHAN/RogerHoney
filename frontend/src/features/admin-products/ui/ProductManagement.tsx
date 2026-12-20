import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { Category } from "../../../entities/category/model/types";
import type { Product } from "../../../entities/product/model/types";
import type { ProductInput } from "../../../entities/product/model/types";
import { ProductForm } from "./ProductForm";
import { getCatalogSettings, updateCatalogSettings } from "../../../entities/catalog/api/catalogSettingsApi";
import { readableApiError } from "../../../shared/api/client";
import { ProductTable } from "./ProductTable";
import { DropdownSelect } from "../../../shared/ui/dropdown-select/DropdownSelect";
import "./ProductManagement.css";

const PAGE_SIZE_OPTIONS = [6, 9, 12, 18, 24, 36, 48, 60];


type ProductManagementProps = {
  products: Product[];
  categories: Category[];
  isLoading: boolean;
  isSaving: boolean;
  error: string;
  onClearError: () => void;
  onSave: (input: ProductInput, productId?: number) => Promise<unknown>;
  onDelete: (productId: number) => Promise<void>;
};

export function ProductManagement(props: ProductManagementProps) {
  const { t, i18n } = useTranslation();
  const { products, categories, isLoading, isSaving, error, onClearError, onSave, onDelete } = props;
  const [searchParams, setSearchParams] = useSearchParams();
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [initialLanguageCode, setInitialLanguageCode] = useState<string | undefined>();
  const [focusNotice, setFocusNotice] = useState("");
  const [search, setSearch] = useState("");
  const [productsPerPage, setProductsPerPage] = useState(12);
  const [savedProductsPerPage, setSavedProductsPerPage] = useState(12);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  const [settingsMessage, setSettingsMessage] = useState("");
  const pageSizeOptions = Array.from(new Set([...PAGE_SIZE_OPTIONS, savedProductsPerPage])).sort((a, b) => a - b);

  useEffect(() => {
    let active = true;
    getCatalogSettings()
      .then((settings) => {
        if (!active) return;
        const value = Math.max(1, Math.min(60, Number(settings.products_per_page) || 12));
        setProductsPerPage(value);
        setSavedProductsPerPage(value);
      })
      .catch((requestError: unknown) => {
        if (active) setSettingsError(readableApiError(requestError));
      })
      .finally(() => {
        if (active) setSettingsLoading(false);
      });
    return () => { active = false; };
  }, []);

  const saveCatalogSettings = async () => {
    setSettingsSaving(true);
    setSettingsError("");
    setSettingsMessage("");
    try {
      const settings = await updateCatalogSettings(productsPerPage);
      const value = settings.products_per_page;
      setProductsPerPage(value);
      setSavedProductsPerPage(value);
      setSettingsMessage(t("adminProducts.settingsSaved"));
    } catch (requestError) {
      setSettingsError(readableApiError(requestError));
    } finally {
      setSettingsSaving(false);
    }
  };
  const visibleProducts = useMemo(() => {
    const locale = i18n.resolvedLanguage === "uk" ? "uk-UA" : "en-US";
    const query = search.trim().toLocaleLowerCase(locale);
    if (!query) return products;

    return products.filter((product) =>
      `${product.name} ${product.category_name}`.toLocaleLowerCase(locale).includes(query),
    );
  }, [products, search, i18n.resolvedLanguage]);

  const startCreate = () => {
    setEditingProduct(null);
    setInitialLanguageCode(undefined);
    setFocusNotice("");
    setFormOpen(true);
    onClearError();
  };
  const startEdit = (product: Product, languageCode?: string) => {
    setEditingProduct(product);
    setInitialLanguageCode(languageCode);
    setFocusNotice("");
    setFormOpen(true);
    onClearError();
  };

  useEffect(() => {
    const focusProduct = searchParams.get("focusProduct");
    if (!focusProduct || isLoading) return;

    const productId = Number(focusProduct);
    const languageCode = searchParams.get("language") ?? undefined;
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("focusProduct");
    nextParams.delete("focusCategory");
    nextParams.delete("language");
    setSearchParams(nextParams, { replace: true });

    if (!Number.isSafeInteger(productId) || productId <= 0) return;
    const product = products.find((item) => item.id === productId);
    if (product) {
      startEdit(product, languageCode);
    } else {
      setFocusNotice(t("adminCatalogTranslationAudit.focusTargetMissing"));
    }
  }, [isLoading, products, searchParams, setSearchParams, t]);
  const deleteProduct = async (product: Product) => {
    if (!window.confirm(t("adminProducts.removeConfirm", { name: product.name }))) return;
    try { await onDelete(product.id); } catch { /* The hook displays the API error above the table. */ }
  };

  return (
    <section className="admin-section-panel">
      <div className="admin-page-heading">
        <div>
          <span className="admin-kicker">{t("adminProducts.kicker")}</span>
          <h1>{t("adminProducts.title")}<span>.</span></h1>
          <p>{t("adminProducts.description")}</p>
        </div>
        <button type="button" className="admin-button admin-button--primary" onClick={startCreate}>＋ {t("adminProducts.add")}</button>
      </div>
      {focusNotice && <div className="admin-notice" role="status">{focusNotice}</div>}
      {
        error && (
          <div className="admin-alert" role="alert">{error}</div>
        )
      }
      {
        categories.length === 0 && !isLoading && (
          <div className="admin-notice">{t("adminProducts.needCategory")}</div>
        )
      }
      {
        formOpen ?
          <ProductForm
            product={editingProduct}
            initialLanguageCode={initialLanguageCode}
            categories={categories}
            isSaving={isSaving}
            onCancel={() => setFormOpen(false)}
            onSave={onSave}
          />
          :
          <div className="admin-data-panel">
            <div className="admin-data-toolbar">
              <div>
                <strong>{t("adminProducts.allProducts")}</strong>
                <span>{t("adminProducts.count", { count: products.length })}</span>
              </div>
              <label className="admin-search">
                <span aria-hidden="true">⌕</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("adminProducts.searchPlaceholder")}
                  aria-label={t("adminProducts.searchAria")}
                />
              </label>
            </div>
            <div className="admin-catalog-settings">
              <div className="admin-catalog-settings-copy">
                <strong>{t("adminProducts.catalogDisplay")}</strong>
                <span>{t("adminProducts.catalogDisplayDescription")}</span>
                {settingsError && <small className="admin-catalog-settings-error" role="alert">{settingsError}</small>}
                {settingsMessage && <small className="admin-catalog-settings-success" role="status">{settingsMessage}</small>}
              </div>
              <div className="admin-catalog-settings-controls">
                <div className="admin-catalog-settings-select">
                  <span id="catalog-page-size-label">{t("adminProducts.pageSize")}</span>
                  <DropdownSelect
                    className="admin-catalog-settings-dropdown"
                    ariaLabelledBy="catalog-page-size-label"
                    options={pageSizeOptions.map((value) => ({ value, label: t("adminProducts.count", { count: value }) }))}
                    value={productsPerPage}
                    onChange={(value) => {
                      setProductsPerPage(value);
                      setSettingsMessage("");
                    }}
                    disabled={settingsLoading || settingsSaving}
                  />
                </div>
                <button
                  type="button"
                  className="admin-button admin-button--primary"
                  onClick={() => void saveCatalogSettings()}
                  disabled={settingsLoading || settingsSaving || productsPerPage === savedProductsPerPage}
                >
                  {settingsSaving ? t("adminProducts.saving") : t("adminProducts.save")}
                </button>
              </div>
            </div>
            <ProductTable
              products={visibleProducts}
              isLoading={isLoading}
              onEdit={startEdit}
              onDelete={(product) => void deleteProduct(product)}
            />
          </div>
      }
    </section>
  );
}
