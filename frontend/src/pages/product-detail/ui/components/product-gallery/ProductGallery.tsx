import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Product, ProductImage } from "../../../../../entities/product/model/types";
import { ArrowIcon } from "../../../../../shared/ui/icons/ArrowIcon";
import { ProductImageViewer } from "./components/product-image-viewer/ProductImageViewer";
import "./ProductGallery.css";

type ProductGalleryProps = {
    product: Product;
    productName: string;
    categoryLabel: string;
};

function getGallery(product: Product): ProductImage[] {
    const images = (product.images ?? []).filter((image) => image.image_url);
    if (images.length) return [...images].sort((left, right) => left.sort_order - right.sort_order);
    return product.image_url
        ? [{ id: null, image_url: product.image_url, sort_order: 0, is_primary: true }]
        : [];
}

export function ProductGallery({ product, productName, categoryLabel }: ProductGalleryProps) {
    const { t } = useTranslation();
    const gallery = getGallery(product);
    const primaryImageIndex = gallery.findIndex((image) => image.is_primary);
    const [activeImageIndex, setActiveImageIndex] = useState(primaryImageIndex >= 0 ? primaryImageIndex : 0);
    const [isViewerOpen, setIsViewerOpen] = useState(false);
    const closeViewer = useCallback(() => setIsViewerOpen(false), []);

    const moveGallery = (direction: -1 | 1) => {
        if (gallery.length < 2) return;
        setActiveImageIndex((current) => (current + direction + gallery.length) % gallery.length);
    };

    return (
        <div className="product-detail-gallery">
            <div className="product-detail-image">
                <span className="product-detail-category">
                    <i aria-hidden="true" />
                    {categoryLabel}
                </span>
                {gallery[activeImageIndex]?.image_url ? (
                    <button
                        type="button"
                        className="product-detail-image-open"
                        onClick={() => setIsViewerOpen(true)}
                        aria-label={t("productDetail.openImageViewer", { name: productName })}
                        title={t("productDetail.openImageViewer", { name: productName })}
                    >
                        <img
                            src={gallery[activeImageIndex].image_url}
                            alt={t("productDetail.photoAlt", { name: productName, index: activeImageIndex + 1 })}
                        />
                    </button>
                ) : (
                    <div className="product-detail-placeholder" role="img" aria-label={productName} />
                )}
                {gallery.length > 1 && (
                    <div className="product-detail-image-arrows" aria-label={t("productDetail.imageSwitch")}>
                        <button type="button" onClick={() => moveGallery(-1)} aria-label={t("productDetail.previousPhoto")}>
                            <ArrowIcon direction="left" size={20} />
                        </button>
                        <button type="button" onClick={() => moveGallery(1)} aria-label={t("productDetail.nextPhoto")}>
                            <ArrowIcon direction="right" size={20} />
                        </button>
                    </div>
                )}
                <span className="product-detail-image-caption">ROGER HONEY <i /> {t("home.brandLine")}</span>
                {gallery.length > 1 && (
                    <span className="product-detail-image-count">
                        {String(activeImageIndex + 1).padStart(2, "0")} <i /> {String(gallery.length).padStart(2, "0")}
                    </span>
                )}
            </div>
            {gallery.length > 1 && (
                <div className="product-detail-thumbnails" aria-label={t("productDetail.photos")}>
                    {gallery.map((image, index) => (
                        <button
                            type="button"
                            key={image.id ?? `${image.image_url}-${index}`}
                            className={index === activeImageIndex ? "is-active" : ""}
                            onClick={() => setActiveImageIndex(index)}
                            aria-label={t("productDetail.showPhoto", { index: index + 1 })}
                            aria-pressed={index === activeImageIndex}
                        >
                            <img src={image.image_url} alt="" loading="lazy" />
                        </button>
                    ))}
                </div>
            )}
            {isViewerOpen && gallery.length > 0 && (
                <ProductImageViewer
                    images={gallery}
                    activeIndex={activeImageIndex}
                    productName={productName}
                    onActiveIndexChange={setActiveImageIndex}
                    onClose={closeViewer}
                />
            )}
        </div>
    );
}
