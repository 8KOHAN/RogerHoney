import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { useTranslation } from "react-i18next";
import "../../../shared/ui/cards/SubsectionCards.css";
import "./CategoriesPage.css";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { Category } from "../../../entities/category/model/types";
import { getCategories } from "../../../entities/category/api/categoriesApi";
import { PageCover } from "../../../shared/ui/page-cover/PageCover";
import { readableApiError } from "../../../shared/api/client";
import { EmptyState } from "../../../shared/ui/feedback/EmptyState";
import { getLocalizedCategory } from "../../../entities/category/lib/getLocalizedCategory";

export function CategoriesPage() {
  const { t, i18n } = useTranslation();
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
        number={t("categories.coverNumber")}
        title={t("categories.coverTitle")}
        emphasis={t("categories.coverEmphasis")}
        description={t("categories.coverDescription")}
      />
      <section className="catalog-section section-space">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="section-label"><span>01</span> / {t("categories.sectionLabel")}</div>
              <h2>{t("categories.sectionTitle")}</h2>
            </div>
            <p>{t("categories.sectionBody")}</p>
          </div>
          {
            loading && (
              <EmptyState role="status">{t("common.loadingCategories")}</EmptyState>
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
                <strong>{t("categories.emptyTitle")}</strong>
                <p>{t("categories.emptyBody")}</p>
              </EmptyState>
            )
          }
          <div className="subsection-grid">
            {
              roots.map((category) => {
                const localizedCategory = getLocalizedCategory(category, i18n.resolvedLanguage);
                return (
                <article className="subsection-card reveal" key={category.id}>
                  <span>{String(category.id).padStart(2, "0")}</span>
                  <h3>{localizedCategory.name}</h3>
                  <p>{localizedCategory.description}</p>
                  {
                    childrenFor(category.id).length > 0 && (
                      <ul className="category-children">
                        {
                          childrenFor(category.id).map((child) => (
                            <li key={child.id}>
                              <Link to={`/products/?category=${child.id}`}>{getLocalizedCategory(child, i18n.resolvedLanguage).name}</Link>
                            </li>
                          ))
                        }
                      </ul>
                    )
                  }
                  <Link className="category-card-link" to={`/products/?category=${category.id}`}>{t("categories.viewProducts")} <b><ArrowIcon direction="up-right" /></b></Link>
                </article>
                );
              })
            }
          </div>
          <Link className="underlined-link" to="/products/">{t("categories.allCatalog")} <span><ArrowIcon direction="up-right" /></span></Link>
        </div>
      </section>
    </>
  );
}
