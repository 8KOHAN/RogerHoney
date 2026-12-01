import { useEffect, useMemo, useRef, useState } from "react";
import type { Category } from "../../../entities/category/model/types";
import type { Product } from "../../../entities/product/model/types";
import type { ProductInput } from "../../../entities/product/model/types";
import { ProductForm } from "./ProductForm";
import { getCatalogSettings, updateCatalogSettings } from "../../../entities/catalog/api/catalogSettingsApi";
import { readableApiError } from "../../../shared/api/client";
import { ProductTable } from "./ProductTable";
import "./ProductManagement.css";

const PAGE_SIZE_OPTIONS = [6, 9, 12, 18, 24, 36, 48, 60];

function formatProductCount(value: number): string {
  const lastTwo = value % 100;
  const lastOne = value % 10;
  const noun = lastTwo >= 11 && lastTwo <= 14
    ? "товарів"
    : lastOne === 1
      ? "товар"
      : lastOne >= 2 && lastOne <= 4
        ? "товари"
        : "товарів";
  return `${value} ${noun}`;
}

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
  const { products, categories, isLoading, isSaving, error, onClearError, onSave, onDelete } = props;
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [productsPerPage, setProductsPerPage] = useState(12);
  const [savedProductsPerPage, setSavedProductsPerPage] = useState(12);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  const [settingsMessage, setSettingsMessage] = useState("");
  const [pageSizeOpen, setPageSizeOpen] = useState(false);
  const pageSizeDropdownRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    if (!pageSizeOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!pageSizeDropdownRef.current?.contains(event.target as Node)) {
        setPageSizeOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPageSizeOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [pageSizeOpen]);

  const saveCatalogSettings = async () => {
    setSettingsSaving(true);
    setSettingsError("");
    setSettingsMessage("");
    try {
      const settings = await updateCatalogSettings(productsPerPage);
      const value = settings.products_per_page;
      setProductsPerPage(value);
      setSavedProductsPerPage(value);
      setSettingsMessage("Налаштування каталогу збережено.");
    } catch (requestError) {
      setSettingsError(readableApiError(requestError));
    } finally {
      setSettingsSaving(false);
    }
  };
  const visibleProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("uk-UA");
    if (!query) return products;

    return products.filter((product) =>
      `${product.name} ${product.category_name}`.toLocaleLowerCase("uk-UA").includes(query),
    );
  }, [products, search]);

  const startCreate = () => { setEditingProduct(null); setFormOpen(true); onClearError(); };
  const startEdit = (product: Product) => { setEditingProduct(product); setFormOpen(true); onClearError(); };
  const deleteProduct = async (product: Product) => {
    if (!window.confirm(`Видалити товар «${product.name}»? Цю дію не можна скасувати.`)) return;
    try { await onDelete(product.id); } catch { /* The hook displays the API error above the table. */ }
  };

  return (
    <section className="admin-section-panel">
      <div className="admin-page-heading">
        <div>
          <span className="admin-kicker">УПРАВЛІННЯ КАТАЛОГОМ</span>
          <h1>Товари<span>.</span></h1>
          <p>Редагуйте асортимент, ціни та фотографії, що відображаються на сайті.</p>
        </div>
        <button type="button" className="admin-button admin-button--primary" onClick={startCreate}>＋ Додати товар</button>
      </div>
      {
        error && (
          <div className="admin-alert" role="alert">{error}</div>
        )
      }
      {
        categories.length === 0 && !isLoading && (
          <div className="admin-notice">Щоб додати товар, спочатку створіть категорію у розділі «Категорії».</div>
        )
      }
      {
        formOpen ?
          <ProductForm
            product={editingProduct}
            categories={categories}
            isSaving={isSaving}
            onCancel={() => setFormOpen(false)}
            onSave={onSave}
          />
          :
          <div className="admin-data-panel">
            <div className="admin-data-toolbar">
              <div>
                <strong>Усі товари</strong>
                <span>{products.length} позицій</span>
              </div>
              <label className="admin-search">
                <span aria-hidden="true">⌕</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Пошук товару…"
                  aria-label="Пошук товарів"
                />
              </label>
            </div>
            <div className="admin-catalog-settings">
              <div className="admin-catalog-settings-copy">
                <strong>Відображення каталогу</strong>
                <span>Скільки товарів показувати на одній сторінці публічного сайту</span>
                {settingsError && <small className="admin-catalog-settings-error" role="alert">{settingsError}</small>}
                {settingsMessage && <small className="admin-catalog-settings-success" role="status">{settingsMessage}</small>}
              </div>
              <div className="admin-catalog-settings-controls">
                <div className="admin-catalog-settings-select">
                  <span id="catalog-page-size-label">Товарів на сторінці</span>
                  <div className="admin-category-select admin-catalog-settings-dropdown" ref={pageSizeDropdownRef}>
                    <button
                      type="button"
                      className={`admin-category-select-trigger${pageSizeOpen ? " is-open" : ""}`}
                      aria-haspopup="listbox"
                      aria-expanded={pageSizeOpen}
                      aria-labelledby="catalog-page-size-label"
                      disabled={settingsLoading || settingsSaving}
                      onClick={() => setPageSizeOpen((open) => !open)}
                      onKeyDown={(event) => {
                        if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setPageSizeOpen(true);
                        }
                      }}
                    >
                      <span>{formatProductCount(productsPerPage)}</span>
                      <span className={`admin-category-select-chevron${pageSizeOpen ? " is-open" : ""}`} aria-hidden="true" />
                    </button>
                    {pageSizeOpen && (
                      <div className="admin-category-select-menu admin-catalog-settings-menu" role="listbox" aria-labelledby="catalog-page-size-label">
                        {pageSizeOptions.map((value) => (
                          <button
                            type="button"
                            key={value}
                            role="option"
                            aria-selected={productsPerPage === value}
                            className={`admin-category-select-option${productsPerPage === value ? " is-selected" : ""}`}
                            onClick={() => {
                              setProductsPerPage(value);
                              setSettingsMessage("");
                              setPageSizeOpen(false);
                            }}
                          >
                            <span>{formatProductCount(value)}</span>
                            {productsPerPage === value && <span className="admin-category-select-check" aria-hidden="true">✓</span>}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  className="admin-button admin-button--primary"
                  onClick={() => void saveCatalogSettings()}
                  disabled={settingsLoading || settingsSaving || productsPerPage === savedProductsPerPage}
                >
                  {settingsSaving ? "Збереження…" : "Зберегти"}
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
