import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { Product } from "../../../entities/product/model/types";
import { getProduct } from "../../../entities/product/api/productsApi";
import { getCategories } from "../../../entities/category/api/categoriesApi";
import type { Category } from "../../../entities/category/model/types";
import { getLocalizedProductCategoryNames } from "../../../entities/product/lib/getLocalizedProductCategoryNames";
import { getLocalizedProduct } from "../../../entities/product/lib/getLocalizedProduct";
import { normalizeLanguage } from "../../../shared/i18n";
import { readableApiError } from "../../../shared/api/client";
import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { EmptyState } from "../../../shared/ui/feedback/EmptyState";
import { isCatalogPath, type CatalogNavigationState } from "../../../shared/lib/catalogNavigation";
import { ProductGallery } from "./components/product-gallery/ProductGallery";
import { ProductPurchasePanel } from "./components/product-purchase-panel/ProductPurchasePanel";
import { ProductDescription } from "./components/product-description/ProductDescription";
import { ProductComments } from "./components/product-comments/ProductComments";
import "./ProductDetailPage.css";

export function ProductDetailPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const location = useLocation();
  const navigationState = location.state as CatalogNavigationState | null;
  const requestedCatalogReturn = navigationState?.catalogReturnTo;
  const hasCatalogReturn = Boolean(requestedCatalogReturn && isCatalogPath(requestedCatalogReturn));
  const catalogReturnTo = hasCatalogReturn ? requestedCatalogReturn as string : "/products/";
  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getCategories()
      .then((loadedCategories) => {
        if (active) setCategories(loadedCategories);
      })
      .catch(() => {
        // Product API category labels remain available as a fallback.
      });

    return () => {
      active = false;
    };
  }, [i18n.resolvedLanguage]);

  useEffect(() => {
    let active = true;
    setProduct(null);
    setError("");

    if (!id || !/^\d+$/.test(id)) {
      setError(t("productDetail.notFound"));
      return () => {
        active = false;
      };
    }

    getProduct(Number(id))
      .then((loadedProduct) => {
        if (active) setProduct(loadedProduct);
      })
      .catch((requestError: unknown) => {
        if (active) setError(readableApiError(requestError));
      });

    return () => {
      active = false;
    };
  }, [id]);

  const locale = normalizeLanguage(i18n.resolvedLanguage ?? i18n.language);
  const localizedProduct = product ? getLocalizedProduct(product, locale) : null;
  const localizedCategoryNames = product
    ? getLocalizedProductCategoryNames(product, categories, locale)
    : [];

  return (
    <section className="product-detail-page">
      <div className="wrap product-detail-wrap">
        {error && <EmptyState role="alert">{error}</EmptyState>}
        {!product && !error && <EmptyState role="status">{t("common.loadingProduct")}</EmptyState>}

        {product && localizedProduct && (
          <>
            <header className="product-detail-heading">
              <div className="product-detail-title-row">
                <Link
                  className="product-detail-title-back"
                  to={catalogReturnTo}
                  state={hasCatalogReturn ? {
                    restoreCatalogScroll: true,
                    catalogLocationKey: navigationState?.catalogLocationKey,
                    catalogScrollY: navigationState?.catalogScrollY,
                    catalogCurrentPage: navigationState?.catalogCurrentPage,
                  } : undefined}
                  aria-label={t("common.toCatalog")}
                  title={t("common.toCatalog")}
                >
                  <ArrowIcon direction="left" size={21} />
                </Link>
                <h1>{localizedProduct.name}</h1>
              </div>
            </header>

            <div className="product-detail-layout">
              <ProductGallery
                key={product.id}
                product={product}
                productName={localizedProduct.name}
                categoryLabel={localizedCategoryNames.join(" · ") || localizedProduct.category_name}
              />
              <ProductPurchasePanel key={product.id} product={product} />
            </div>

            <ProductDescription description={localizedProduct.description} />
            <ProductComments key={product.id} productId={product.id} />
          </>
        )}
      </div>
    </section>
  );
}
