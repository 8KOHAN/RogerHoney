import { useTranslation } from "react-i18next";
import "./ProductPage.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import type { Product } from "../../../entities/product/model/types";
import type { Category } from "../../../entities/category/model/types";
import { getCategoryPath } from "../../../entities/category/lib/getCategoryPath";
import { getProducts } from "../../../entities/product/api/productsApi";
import { getCategories } from "../../../entities/category/api/categoriesApi";
import { getCatalogSettings } from "../../../entities/catalog/api/catalogSettingsApi";
import { ProductCard } from "../../../features/products/ui/ProductCard";
import { PageCover } from "../../../shared/ui/page-cover/PageCover";
import { DropdownSelect } from "../../../shared/ui/dropdown-select/DropdownSelect";
import { EmptyState } from "../../../shared/ui/feedback/EmptyState";
import { readableApiError } from "../../../shared/api/client";

const DEFAULT_PRODUCTS_PER_PAGE = 12;
const CATALOG_POSITION_PREFIX = "roger-honey-catalog-position:";

type CatalogPosition = { scrollY: number; currentPage: number };

function readCatalogPosition(locationKey: string): CatalogPosition | null {
  try {
    const stored = window.sessionStorage.getItem(`${CATALOG_POSITION_PREFIX}${locationKey}`);
    if (!stored) return null;
    const value = JSON.parse(stored) as Partial<CatalogPosition>;
    if (!Number.isFinite(value.scrollY) || !Number.isInteger(value.currentPage)) return null;
    return {
      scrollY: Math.max(0, value.scrollY as number),
      currentPage: Math.max(1, value.currentPage as number),
    };
  } catch {
    return null;
  }
}

type PaginationItem = number | "leading-gap" | "trailing-gap";

function getPaginationItems(current: number, total: number): PaginationItem[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, "trailing-gap", total];
  if (current >= total - 3) return [1, "leading-gap", total - 4, total - 3, total - 2, total - 1, total];
  return [1, "leading-gap", current - 1, current, current + 1, "trailing-gap", total];
}

export function ProductsPage() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const [returnPosition] = useState(() => ({
    locationKey: location.key,
    position: readCatalogPosition(location.key),
  }));
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [productsPerPage, setProductsPerPage] = useState(DEFAULT_PRODUCTS_PER_PAGE);
  const [currentPage, setCurrentPage] = useState(() => returnPosition.position?.currentPage ?? 1);
  const productGridRef = useRef<HTMLDivElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get("category") ?? "all";
  const previousSelectedCategoryRef = useRef(selectedCategory);

  const selectCategory = (categoryId: string) => {
    setSearchParams(categoryId === "all" ? {} : { category: categoryId });
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      getProducts(),
      getCategories(),
      getCatalogSettings().catch(() => ({ products_per_page: DEFAULT_PRODUCTS_PER_PAGE })),
    ])
      .then(([loadedProducts, loadedCategories, catalogSettings]) => {
        if (!active) return;
        setProducts(loadedProducts);
        setCategories(loadedCategories);
        const pageSize = Number(catalogSettings.products_per_page) || DEFAULT_PRODUCTS_PER_PAGE;
        setProductsPerPage(Math.max(1, Math.min(60, pageSize)));
      })
      .catch((requestError: unknown) => {
        if (active) setError(readableApiError(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const matchingCategoryIds = useMemo(() => {
    if (selectedCategory === "all") return null;

    const selectedId = Number(selectedCategory);
    if (!Number.isInteger(selectedId)) return new Set<number>();

    const included = new Set<number>([selectedId]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const category of categories) {
        if (category.parent !== null && included.has(category.parent) && !included.has(category.id)) {
          included.add(category.id);
          changed = true;
        }
      }
    }
    return included;
  }, [categories, selectedCategory]);

  const visibleProducts = matchingCategoryIds === null
    ? products
    : products.filter((product) => (product.categories ?? []).some((categoryId) => matchingCategoryIds.has(categoryId)));

  useEffect(() => {
    if (previousSelectedCategoryRef.current === selectedCategory) return;
    previousSelectedCategoryRef.current = selectedCategory;
    setCurrentPage(1);
  }, [selectedCategory]);

  useEffect(() => {
    const savedPosition = returnPosition.position;
    if (loading || !savedPosition || location.key !== returnPosition.locationKey) return;
    const storageKey = `${CATALOG_POSITION_PREFIX}${returnPosition.locationKey}`;
    try {
      window.sessionStorage.removeItem(storageKey);
    } catch {
      // The saved position is optional; the catalog remains usable without session storage.
    }
    const frame = window.requestAnimationFrame(() => {
      window.scrollTo({ top: savedPosition.scrollY, left: 0, behavior: "auto" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [loading, location.key, returnPosition]);

  const totalPages = Math.ceil(visibleProducts.length / productsPerPage);
  const safeCurrentPage = Math.min(currentPage, Math.max(1, totalPages));
  const firstVisibleIndex = visibleProducts.length === 0 ? 0 : (safeCurrentPage - 1) * productsPerPage;
  const pageProducts = visibleProducts.slice(firstVisibleIndex, firstVisibleIndex + productsPerPage);
  const paginationItems = getPaginationItems(safeCurrentPage, totalPages);

  const changePage = (page: number) => {
    if (page < 1 || page > totalPages || page === safeCurrentPage) return;
    setCurrentPage(page);
    productGridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <PageCover
        className="products-cover"
        number={t("catalog.coverNumber")}
        title={t("catalog.coverTitle")}
        emphasis={t("catalog.coverEmphasis")}
        description={t("catalog.coverDescription")}
      />
      <section className="catalog-section section-space">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="section-label"><span>01</span> / {t("catalog.sectionLabel")}</div>
              <h2>{t("catalog.sectionTitle")}</h2>
            </div>

          </div>
          <div className="catalog-toolbar">
            <div className="catalog-category-filter">
              <span className="catalog-filter-label" id="catalog-category-label">{t("catalog.category")}</span>
              <DropdownSelect
                className="catalog-category-select"
                ariaLabelledBy="catalog-category-label"
                options={[
                  { value: "all", label: t("catalog.allProducts") },
                  ...categories.map((category) => ({
                    value: String(category.id),
                    label: getCategoryPath(category.id, categories, i18n.resolvedLanguage, t("catalog.categoryNotFound")),
                  })),
                ]}
                value={selectedCategory}
                onChange={selectCategory}
                placeholder={selectedCategory === "all" ? t("catalog.allProducts") : getCategoryPath(Number(selectedCategory), categories, i18n.resolvedLanguage, t("catalog.categoryNotFound"))}
              />
            </div>
          </div>
          {
            loading && (
              <EmptyState role="status">{t("common.loadingCatalog")}</EmptyState>
            )
          }
          {
            error && (
              <p className="form-error" role="alert">{error}</p>
            )
          }
          {
            !loading && !error && visibleProducts.length === 0 && (
              <EmptyState>
                <strong>{t("catalog.emptyTitle")}</strong>
                <p>{t("catalog.emptyBody")}</p>
              </EmptyState>
            )
          }
          <div className="catalog-grid" ref={productGridRef}>
            {
              pageProducts.map((product) => (
                <ProductCard key={product.id} product={product} catalogPage={safeCurrentPage} />
              ))
            }
          </div>
          {!loading && !error && visibleProducts.length > 0 && (
            <div className="catalog-pagination-wrap">
              <p className="catalog-pagination-summary">
                {t("catalog.paginationSummary", { start: firstVisibleIndex + 1, end: Math.min(firstVisibleIndex + productsPerPage, visibleProducts.length), total: visibleProducts.length })}
              </p>
              {totalPages > 1 && (
                <nav className="catalog-pagination" aria-label={t("catalog.paginationLabel")}>
                  <button
                    type="button"
                    className="catalog-page-arrow"
                    onClick={() => changePage(safeCurrentPage - 1)}
                    disabled={safeCurrentPage === 1}
                    aria-label={t("common.previousPage")}
                  >‹</button>
                  {paginationItems.map((item, index) => (
                    typeof item === "number" ? (
                      <button
                        type="button"
                        key={item}
                        className={`catalog-page-number${item === safeCurrentPage ? " is-active" : ""}`}
                        onClick={() => changePage(item)}
                        aria-current={item === safeCurrentPage ? "page" : undefined}
                      >{item}</button>
                    ) : (
                      <span className="catalog-page-gap" key={`${item}-${index}`} aria-hidden="true">…</span>
                    )
                  ))}
                  <button
                    type="button"
                    className="catalog-page-arrow"
                    onClick={() => changePage(safeCurrentPage + 1)}
                    disabled={safeCurrentPage >= totalPages}
                    aria-label={t("common.nextPage")}
                  >›</button>
                </nav>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}