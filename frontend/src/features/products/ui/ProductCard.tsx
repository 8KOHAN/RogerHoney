import "./ProductCard.css";
import { Link } from "react-router-dom";
import type { Product } from "../../../entities/product/model/types";
import { formatPrice } from "../../../entities/product/lib/formatPrice";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="catalog-card catalog-card--honey reveal">
      {
        product.image_url
          ?
          <img
            className="catalog-card-photo"
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            decoding="async"
          />

          :
          <div className="catalog-card-image" role="img" aria-label={product.name} />
      }
      <div className="catalog-card-content">
        <span className="catalog-card-category">{product.category_name}</span>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <div className="catalog-card-bottom">
          <strong>{formatPrice(product.price)}</strong>
          <Link to={`/products/${product.id}/`} aria-label={`Детальніше про ${product.name}`}>↗</Link>
        </div>
      </div>
    </article>
  );
}
