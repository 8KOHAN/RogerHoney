import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import "./ProductCard.css";
import { Link, useLocation, useNavigate } from "react-router-dom";
import type { MouseEvent } from "react";
import { saveCatalogScroll } from "../../../shared/lib/catalogNavigation";
import type { Product } from "../../../entities/product/model/types";
import type { Category } from "../../../entities/category/model/types";
import { getLocalizedProductCategoryNames } from "../../../entities/product/lib/getLocalizedProductCategoryNames";
import { formatPrice } from "../../../entities/product/lib/formatPrice";
import { getLocalizedProduct } from "../../../entities/product/lib/getLocalizedProduct";
import { useTranslation } from "react-i18next";

type ProductCardProps = {
  product: Product;
  categories: Category[];
  catalogPage: number;
};

export function ProductCard({ product, categories, catalogPage }: ProductCardProps) {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const catalogReturnTo = `${location.pathname}${location.search}${location.hash}`;
  const productUrl = `/products/${product.id}/`;
  const localizedProduct = getLocalizedProduct(product, i18n.resolvedLanguage);
  const categoryLabel =
    getLocalizedProductCategoryNames(product, categories, i18n.resolvedLanguage)[0] ??
    localizedProduct.category_name;
  const variants = product.variants ?? [];
  const hasPriceRange = variants.length > 1;

  const handleProductNavigation = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    const catalogScrollY = window.scrollY;
    saveCatalogScroll(location.key, catalogReturnTo, catalogScrollY, catalogPage);
    navigate(productUrl, {
      state: {
        catalogReturnTo,
        catalogLocationKey: location.key,
        catalogScrollY,
        catalogCurrentPage: catalogPage,
      },
    });
  };

  return (
    <article className="catalog-card catalog-card--honey reveal">
      <Link
        className="catalog-card-media"
        to={productUrl}
        state={{ catalogReturnTo }}
        onClick={handleProductNavigation}
        aria-label={t("productCard.readMoreAria", { name: localizedProduct.name })}
      >
        {product.image_url ? (
          <img
            className="catalog-card-photo"
            src={product.image_url}
            alt={localizedProduct.name}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="catalog-card-image" role="img" aria-label={localizedProduct.name} />
        )}
        <span className="catalog-card-category">{categoryLabel}</span>
      </Link>
      <div className="catalog-card-content">
        <h3>{localizedProduct.name}</h3>
        <p className="catalog-card-description">{localizedProduct.description}</p>
        <div className="catalog-card-bottom">
          <strong>{hasPriceRange ? t("common.priceFrom", { price: formatPrice(product.price, i18n.resolvedLanguage) }) : formatPrice(product.price, i18n.resolvedLanguage)}</strong>
          <Link
            className="catalog-card-read-more"
            to={productUrl}
            state={{ catalogReturnTo }}
            onClick={handleProductNavigation}
            aria-label={t("productCard.readMoreAria", { name: localizedProduct.name })}
          >
            <span>{t("common.readMore")}</span>
            <span aria-hidden="true"><ArrowIcon direction="up-right" /></span>
          </Link>
        </div>
      </div>
    </article>
  );
}
