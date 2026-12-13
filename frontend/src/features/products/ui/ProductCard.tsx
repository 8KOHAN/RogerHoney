import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import "./ProductCard.css";
import { Link } from "react-router-dom";
import type { Product } from "../../../entities/product/model/types";
import { formatPrice } from "../../../entities/product/lib/formatPrice";
import { getLocalizedProduct } from "../../../entities/product/lib/getLocalizedProduct";
import { useTranslation } from "react-i18next";

export function ProductCard({ product }: { product: Product }) {
  const { t, i18n } = useTranslation();
  const localizedProduct = getLocalizedProduct(product, i18n.resolvedLanguage);
  const variants = product.variants ?? [];
  const hasPriceRange = variants.length > 1;

  return (
    <article className="catalog-card catalog-card--honey reveal">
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
      <div className="catalog-card-content">
        <span className="catalog-card-category">{localizedProduct.category_name}</span>
        <h3>{localizedProduct.name}</h3>
        <p className="catalog-card-description">{localizedProduct.description}</p>
        <div className="catalog-card-bottom">
          <strong>{hasPriceRange ? t("common.priceFrom", { price: formatPrice(product.price, i18n.resolvedLanguage) }) : formatPrice(product.price, i18n.resolvedLanguage)}</strong>
          <Link
            className="catalog-card-read-more"
            to={`/products/${product.id}/`}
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
