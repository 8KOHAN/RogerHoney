import "../../../shared/ui/EmptyState.css";
import "./ProductDetailPage.css";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Product } from "../../../entities/product/model/types";
import { getProduct } from "../../../entities/product/api/productsApi";
import { formatPrice } from "../../../entities/product/lib/formatPrice";
import { PageCover } from "../../../shared/ui/PageCover";
import { readableApiError } from "../../../shared/api/client";

export function ProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!id || !/^\d+$/.test(id)) {
      setError("Товар не знайдено.");
      return;
    }
    getProduct(Number(id)).then((value) => { if (active) setProduct(value); })
      .catch((requestError: unknown) => { if (active) setError(readableApiError(requestError)); });
    return () => { active = false; };
  }, [id]);

  return (
    <>
      <PageCover
        className="products-cover"
        number="05.1 / PRODUCT DETAILS"
        title={<>Продукт із</>}
        emphasis="нашої пасіки."
        description="Детальніше про продукт і його походження."
      />
      <section className="product-detail-section section-space">
        <div className="wrap">
          {
            error && (
              <div className="empty-state" role="alert">{error}</div>
            )
          }
          {
            !product && !error && (
              <p className="empty-state">Завантажуємо інформацію про товар...</p>
            )
          }
          {
            product && (
              <div className="product-detail-layout">
                <div className="product-detail-image">
                  {
                    product.image_url ?
                      <img src={product.image_url} alt={product.name} />
                      :
                      <div className="product-detail-placeholder" role="img" aria-label={product.name} />
                  }
                </div>
                <div className="product-detail-copy">
                  <div className="section-label"><span>01</span> / {product.category_name}</div>
                  <h2>{product.name}</h2>
                  <p>{product.description}</p>
                  <strong className="product-detail-price">{formatPrice(product.price)}</strong>
                  <p className="product-detail-note">Наявність та умови придбання залежать від сезону. Уточнюйте актуальну інформацію перед замовленням.</p>
                  <Link className="button button-honey" to="/contacts/">Зв'язатися щодо товару <span>↗</span></Link>
                  <div>
                    <Link className="underlined-link" to="/products/">← Повернутися до каталогу</Link>
                  </div>
                </div>
              </div>
            )
          }
        </div>
      </section>
    </>
  );
}
