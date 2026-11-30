import { ArrowIcon } from "../../../shared/ui/ArrowIcon";
import "../../../shared/ui/EmptyState.css";
import "./ProductPage.css";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { Product } from "../../../entities/product/model/types";
import type { Category } from "../../../entities/category/model/types";
import { getProducts } from "../../../entities/product/api/productsApi";
import { getCategories } from "../../../entities/category/api/categoriesApi";
import { ProductCard } from "../../../features/products/ui/ProductCard";
import { PageCover } from "../../../shared/ui/PageCover";
import { readableApiError } from "../../../shared/api/client";

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get("category") ?? "all";

  useEffect(() => {
    let active = true;
    Promise.all([getProducts(), getCategories()])
      .then(([loadedProducts, loadedCategories]) => {
        if (!active) return;
        setProducts(loadedProducts);
        setCategories(loadedCategories);
      })
      .catch((requestError: unknown) => {
        if (active) setError(readableApiError(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const visibleProducts = selectedCategory === "all"
    ? products
    : products.filter((product) => String(product.category) === selectedCategory);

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
            <p>У каталозі {visibleProducts.length} позицій. Актуальні товари та ціни зберігаються у базі даних.</p>
          </div>
          <div className="catalog-toolbar">
            <label htmlFor="catalog-category">Категорія</label>
            <select
              id="catalog-category"
              className="catalog-filter"
              value={selectedCategory}
              onChange={(event) => setSearchParams(event.target.value === "all" ? {} : { category: event.target.value })}
            >
              <option value="all">Усі товари</option>
              {
                categories.map((category) => (
                  <option value={category.id} key={category.id}>{category.name}</option>
                ))
              }
            </select>
            <Link className="underlined-link" to="/products/categories/">Переглянути категорії <span><ArrowIcon direction="up-right" /></span></Link>
          </div>
          {
            loading && (
              <p className="empty-state" role="status">Завантажуємо каталог...</p>
            )
          }
          {
            error && (
              <p className="form-error" role="alert">{error}</p>
            )
          }
          {
            !loading && !error && visibleProducts.length === 0 && (
              <div className="empty-state">
                <strong>Каталог поки порожній.</strong>
                <p>Товари з'являться тут після додавання адміністратором.</p>
              </div>
            )
          }
          <div className="catalog-grid">
            {
              visibleProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))
            }
          </div>
        </div>
      </section>
    </>
  );
}
