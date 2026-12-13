import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import "./ProductPage.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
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

type PaginationItem = number | "leading-gap" | "trailing-gap";

function getPaginationItems(current: number, total: number): PaginationItem[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, "trailing-gap", total];
  if (current >= total - 3) return [1, "leading-gap", total - 4, total - 3, total - 2, total - 1, total];
  return [1, "leading-gap", current - 1, current, current + 1, "trailing-gap", total];
}

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [productsPerPage, setProductsPerPage] = useState(DEFAULT_PRODUCTS_PER_PAGE);
  const [currentPage, setCurrentPage] = useState(1);
  const productGridRef = useRef<HTMLDivElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get("category") ?? "all";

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

  useEffect(() => { setCurrentPage(1); }, [selectedCategory]);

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
        number="05 / PRODUCTS FROM THE APIARY"
        title={<>Смак, створений</>}
        emphasis="природою."
        description="Знайомтеся з продуктами, які створює бджолина сім'я та дбайлива праця пасічника."
      />
      <section className="catalog-section section-space">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="section-label"><span>01</span> / ПРОДУКЦІЯ ROGER HONEY</div>
              <h2>Знайомство з<br /><em>продуктами пасіки.</em></h2>
            </div>

          </div>
          <div className="catalog-toolbar">
            <div className="catalog-category-filter">
              <span className="catalog-filter-label" id="catalog-category-label">Категорія</span>
              <DropdownSelect
                className="catalog-category-select"
                ariaLabelledBy="catalog-category-label"
                options={[
                  { value: "all", label: "Усі товари" },
                  ...categories.map((category) => ({
                    value: String(category.id),
                    label: getCategoryPath(category.id, categories),
                  })),
                ]}
                value={selectedCategory}
                onChange={selectCategory}
                placeholder={selectedCategory === "all" ? "Усі товари" : getCategoryPath(Number(selectedCategory), categories)}
              />
            </div>
            <Link className="underlined-link" to="/products/categories/">Переглянути категорії <span><ArrowIcon direction="up-right" /></span></Link>
          </div>
          {
            loading && (
              <EmptyState role="status">Завантажуємо каталог...</EmptyState>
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
                <strong>Каталог поки порожній.</strong>
                <p>Товари з'являться тут після додавання адміністратором.</p>
              </EmptyState>
            )
          }
          <div className="catalog-grid" ref={productGridRef}>
            {
              pageProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))
            }
          </div>
          {!loading && !error && visibleProducts.length > 0 && (
            <div className="catalog-pagination-wrap">
              <p className="catalog-pagination-summary">
                Показано <strong>{firstVisibleIndex + 1}–{Math.min(firstVisibleIndex + productsPerPage, visibleProducts.length)}</strong> із {visibleProducts.length} товарів
              </p>
              {totalPages > 1 && (
                <nav className="catalog-pagination" aria-label="Сторінки каталогу">
                  <button
                    type="button"
                    className="catalog-page-arrow"
                    onClick={() => changePage(safeCurrentPage - 1)}
                    disabled={safeCurrentPage === 1}
                    aria-label="Попередня сторінка"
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
                    aria-label="Наступна сторінка"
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
