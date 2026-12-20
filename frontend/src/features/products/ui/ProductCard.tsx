import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import "./ProductCard.css";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { saveCatalogScroll } from "../../../shared/lib/catalogNavigation";
import type { Product } from "../../../entities/product/model/types";
import { formatPrice } from "../../../entities/product/lib/formatPrice";
import { getLocalizedProduct } from "../../../entities/product/lib/getLocalizedProduct";
import { useTranslation } from "react-i18next";

export function ProductCard({ product, catalogPage }: { product: Product; catalogPage: number }) {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const catalogReturnTo = `${location.pathname}${location.search}${location.hash}`;
  const localizedProduct = getLocalizedProduct(product, i18n.resolvedLanguage);
  const variants = product.variants ?? [];
  const hasPriceRange = variants.length > 1;

  return (
    <article className="catalog-card catalog-card--honey reveal">
      <div className="catalog-card-media">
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
        <span className="catalog-card-category">{localizedProduct.category_name}</span>
      </div>
      <div className="catalog-card-content">
        <h3>{localizedProduct.name}</h3>
        <p className="catalog-card-description">{localizedProduct.description}</p>
        <div className="catalog-card-bottom">
          <strong>{hasPriceRange ? t("common.priceFrom", { price: formatPrice(product.price, i18n.resolvedLanguage) }) : formatPrice(product.price, i18n.resolvedLanguage)}</strong>
          <Link
            className="catalog-card-read-more"
            to={`/products/${product.id}/`}
            state={{ catalogReturnTo }}
            onClick={(event) => {
              if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

              event.preventDefault();
              const catalogScrollY = window.scrollY;
              saveCatalogScroll(location.key, catalogReturnTo, catalogScrollY, catalogPage);
              navigate(`/products/${product.id}/`, {
                state: {
                  catalogReturnTo,
                  catalogLocationKey: location.key,
                  catalogScrollY,
                  catalogCurrentPage: catalogPage,
                },
              });
            }}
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
