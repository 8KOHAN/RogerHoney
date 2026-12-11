import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import "./ProductCard.css";
import { Link } from "react-router-dom";
import type { Product } from "../../../entities/product/model/types";
import { formatPrice } from "../../../entities/product/lib/formatPrice";

export function ProductCard({ product }: { product: Product }) {
  const variants = product.variants ?? [];
  const hasPriceRange = variants.length > 1;

  return (
    <article className="catalog-card catalog-card--honey reveal">
      {product.image_url ? (
        <img
          className="catalog-card-photo"
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          decoding="async"
        />
      ) : (
        <div className="catalog-card-image" role="img" aria-label={product.name} />
      )}
      <div className="catalog-card-content">
        <span className="catalog-card-category">{product.category_name}</span>
        <h3>{product.name}</h3>
        <p className="catalog-card-description">{product.description}</p>
        <div className="catalog-card-bottom">
          <strong>{hasPriceRange ? `Від ${formatPrice(product.price)}` : formatPrice(product.price)}</strong>
          <Link
            className="catalog-card-read-more"
            to={`/products/${product.id}/`}
            aria-label={`Читати докладніше про ${product.name}`}
          >
            <span>Читати докладніше</span>
            <span aria-hidden="true"><ArrowIcon direction="up-right" /></span>
          </Link>
        </div>
      </div>
    </article>
  );
}
