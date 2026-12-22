import { useTranslation } from "react-i18next";
import "./ProductPage.css";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigationType, useSearchParams } from "react-router-dom";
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
import { getSavedCatalogScroll, type CatalogNavigationState } from "../../../shared/lib/catalogNavigation";

const DEFAULT_PRODUCTS_PER_PAGE = 12;

type CatalogDataCache = {
  products: Product[];
  categories: Category[];
  productsPerPage: number;
};

// Keep the catalog available while a product page is open so returning to it
// does not wait for the API before restoring the previous scroll position.
let catalogDataCache: CatalogDataCache | null = null;

type PaginationItem = number | "leading-gap" | "trailing-gap";

function getPaginationItems(current: number, total: number): PaginationItem[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, "trailing-gap", total];
  if (current >= total - 3) return [1, "leading-gap", total - 4, total - 3, total - 2, total - 1, total];
  return [1, "leading-gap", current - 1, current, current + 1, "trailing-gap", total];
}

function scrollToCatalogToolbar(target: HTMLElement | null): void {
  if (!target) return;

  const header = document.querySelector<HTMLElement>("[data-header]");
  const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
  const topGap = window.matchMedia("(max-width: 640px)").matches ? 8 : 20;
  const targetTop = target.getBoundingClientRect().top + window.scrollY - headerBottom - topGap;

  // The global stylesheet enables smooth scrolling. Keep this correction
  // synchronous so content-height changes cannot interrupt the final position.
  const root = document.documentElement;
  const previousScrollBehavior = root.style.getPropertyValue("scroll-behavior");
  const previousScrollBehaviorPriority = root.style.getPropertyPriority("scroll-behavior");
  root.style.setProperty("scroll-behavior", "auto", "important");
  window.scrollTo({ top: Math.max(0, targetTop), left: 0, behavior: "auto" });

  if (previousScrollBehavior) {
    root.style.setProperty("scroll-behavior", previousScrollBehavior, previousScrollBehaviorPriority);
  } else {
    root.style.removeProperty("scroll-behavior");
  }
}

export function ProductsPage() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const navigationType = useNavigationType();
  const catalogUrl = `${location.pathname}${location.search}${location.hash}`;
  const [returnPosition] = useState(() => {
    const navigationState = location.state as CatalogNavigationState | null;
    const savedPosition = getSavedCatalogScroll(location.key, catalogUrl);
    const shouldRestorePosition = navigationState?.restoreCatalogScroll === true || navigationType === "POP";
    const statePosition = navigationState?.restoreCatalogScroll === true &&
      typeof navigationState.catalogScrollY === "number" &&
      Number.isFinite(navigationState.catalogScrollY)
      ? {
          locationKey: navigationState.catalogLocationKey ?? location.key,
          url: catalogUrl,
          scrollY: Math.max(0, navigationState.catalogScrollY),
          currentPage: typeof navigationState.catalogCurrentPage === "number" &&
            Number.isInteger(navigationState.catalogCurrentPage) && navigationState.catalogCurrentPage > 0
            ? navigationState.catalogCurrentPage
            : 1,
          updatedAt: Date.now(),
        }
      : null;

    return {
      url: catalogUrl,
      position: shouldRestorePosition ? savedPosition ?? statePosition : null,
    };
  });
  const initialCatalogData = catalogDataCache;
  const [products, setProducts] = useState<Product[]>(() => initialCatalogData?.products ?? []);
  const [categories, setCategories] = useState<Category[]>(() => initialCatalogData?.categories ?? []);
  const [loading, setLoading] = useState(() => initialCatalogData === null);
  const [error, setError] = useState("");
  const [productsPerPage, setProductsPerPage] = useState(
    () => initialCatalogData?.productsPerPage ?? DEFAULT_PRODUCTS_PER_PAGE,
  );
  const [currentPage, setCurrentPage] = useState(() => returnPosition.position?.currentPage ?? 1);
  const catalogToolbarRef = useRef<HTMLDivElement>(null);
  const pendingPaginationScrollRef = useRef(false);
  const pendingCategoryScrollRef = useRef(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get("category") ?? "all";

  const selectCategory = (categoryId: string) => {
    if (categoryId === selectedCategory) return;

    // Reset the page in the same interaction as the filter change. Doing this
    // in a passive effect caused an intermediate render with a stale page and
    // could trigger browser scroll anchoring when categories had different sizes.
    pendingCategoryScrollRef.current = true;
    setCurrentPage(1);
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
        const pageSize = Number(catalogSettings.products_per_page) || DEFAULT_PRODUCTS_PER_PAGE;
        const normalizedPageSize = Math.max(1, Math.min(60, pageSize));

        catalogDataCache = {
          products: loadedProducts,
          categories: loadedCategories,
          productsPerPage: normalizedPageSize,
        };
        setProducts(loadedProducts);
        setCategories(loadedCategories);
        setProductsPerPage(normalizedPageSize);
      })
      .catch((requestError: unknown) => {
        // Keep cached data visible if a background refresh fails.
        if (active && initialCatalogData === null) {
          setError(readableApiError(requestError));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [i18n.resolvedLanguage]);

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

  useLayoutEffect(() => {
    const savedPosition = returnPosition.position;
    if (loading || !savedPosition) return;

    // The global stylesheet enables smooth scrolling. Temporarily override it
    // so history restoration happens synchronously, before the browser paints.
    const root = document.documentElement;
    const previousScrollBehavior = root.style.getPropertyValue("scroll-behavior");
    const previousScrollBehaviorPriority = root.style.getPropertyPriority("scroll-behavior");

    root.style.setProperty("scroll-behavior", "auto", "important");
    window.scrollTo({ top: savedPosition.scrollY, left: 0, behavior: "auto" });

    if (previousScrollBehavior) {
      root.style.setProperty("scroll-behavior", previousScrollBehavior, previousScrollBehaviorPriority);
    } else {
      root.style.removeProperty("scroll-behavior");
    }
  }, [loading, returnPosition]);

  const totalPages = Math.ceil(visibleProducts.length / productsPerPage);
  const safeCurrentPage = Math.min(currentPage, Math.max(1, totalPages));
  const firstVisibleIndex = visibleProducts.length === 0 ? 0 : (safeCurrentPage - 1) * productsPerPage;
  const pageProducts = visibleProducts.slice(firstVisibleIndex, firstVisibleIndex + productsPerPage);
  const paginationItems = getPaginationItems(safeCurrentPage, totalPages);

  useLayoutEffect(() => {
    if (!pendingPaginationScrollRef.current) return;
    pendingPaginationScrollRef.current = false;

    // Run after React commits the new product list so the target is measured
    // against the final layout, even when the next page has fewer cards.
    scrollToCatalogToolbar(catalogToolbarRef.current);
  }, [safeCurrentPage]);

  useLayoutEffect(() => {
    if (!pendingCategoryScrollRef.current) return;
    pendingCategoryScrollRef.current = false;

    // Keep category changes anchored to the filter instead of allowing the
    // browser to preserve a card position in a list that has just changed.
    scrollToCatalogToolbar(catalogToolbarRef.current);
  }, [selectedCategory, safeCurrentPage]);

  const changePage = (page: number) => {
    if (page < 1 || page > totalPages || page === safeCurrentPage) return;
    pendingPaginationScrollRef.current = true;
    setCurrentPage(page);
  };

  return (
    <>
      <PageCover
        className={`products-cover${returnPosition.position && loading ? " products-cover--restoring" : ""}`}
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
          <div className="catalog-toolbar" ref={catalogToolbarRef}>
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
          <div className="catalog-grid">
            {
              pageProducts.map((product) => (
                <ProductCard key={product.id} product={product} categories={categories} catalogPage={safeCurrentPage} />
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