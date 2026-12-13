import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import "../../../shared/ui/cards/SubsectionCards.css";
import "./CategoriesPage.css";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { Category } from "../../../entities/category/model/types";
import { getCategories } from "../../../entities/category/api/categoriesApi";
import { PageCover } from "../../../shared/ui/page-cover/PageCover";
import { readableApiError } from "../../../shared/api/client";
import { EmptyState } from "../../../shared/ui/feedback/EmptyState";

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    getCategories().then((items) => { if (active) setCategories(items); })
      .catch((requestError: unknown) => { if (active) setError(readableApiError(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const roots = categories.filter((category) => category.parent === null);
  const childrenFor = (id: number) => categories.filter((category) => category.parent === id);

  return (
    <>
      <PageCover
        className="products-cover"
        number="05.2 / PRODUCT CATEGORIES"
        title={<>У кожного продукту</>}
        emphasis="своя історія."
        description="Категорії допоможуть зорієнтуватися у продуктах нашої пасіки."
      />
      <section className="catalog-section section-space">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="section-label"><span>01</span> / КАТЕГОРІЇ</div>
              <h2>Світ продуктів<br /><em>пасіки.</em></h2>
            </div>
            <p>Добірки продуктів ROGER HONEY.</p>
          </div>
          {
            loading && (
              <EmptyState role="status">Завантажуємо категорії...</EmptyState>
            )
          }
          {
            error && (
              <p className="form-error" role="alert">{error}</p>
            )
          }
          {
            !loading && !error && roots.length === 0 && (
              <EmptyState>
                <strong>Категорії ще не додані.</strong>
                <p>Адміністратор зможе створити їх у панелі керування.</p>
              </EmptyState>
            )
          }
          <div className="subsection-grid">
            {
              roots.map((category) => (
                <article className="subsection-card reveal" key={category.id}>
                  <span>{String(category.id).padStart(2, "0")}</span>
                  <h3>{category.name}</h3>
                  <p>{category.description}</p>
                  {
                    childrenFor(category.id).length > 0 && (
                      <ul className="category-children">
                        {
                          childrenFor(category.id).map((child) => (
                            <li key={child.id}>
                              <Link to={`/products/?category=${child.id}`}>{child.name}</Link>
                            </li>
                          ))
                        }
                      </ul>
                    )
                  }
                  <Link className="category-card-link" to={`/products/?category=${category.id}`}>Переглянути товари <b><ArrowIcon direction="up-right" /></b></Link>
                </article>
              ))
            }
          </div>
          <Link className="underlined-link" to="/products/">До всього каталогу <span><ArrowIcon direction="up-right" /></span></Link>
        </div>
      </section>
    </>
  );
}
