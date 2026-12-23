import { useState, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import type { GalleryDraft } from "../product-form/model/types";
import { MAX_GALLERY_IMAGES } from "../product-form/lib/productFormHelpers";
import { ArrowIcon } from "../../../../../shared/ui/icons/ArrowIcon";
import "./ProductGallerySection.css";

type ProductGallerySectionProps = {
    gallery: GalleryDraft[];
    onAddImages: (event: ChangeEvent<HTMLInputElement>) => void;
    onRemoveImage: (key: string) => void;
    onMoveImage: (fromKey: string, toKey: string) => void;
    onSetPrimaryImage: (key: string) => void;
};

export function ProductGallerySection({
    gallery,
    onAddImages,
    onRemoveImage,
    onMoveImage,
    onSetPrimaryImage,
}: ProductGallerySectionProps) {
    const { t } = useTranslation();
    const [draggedImageKey, setDraggedImageKey] = useState<string | null>(null);

    return (
        <section className="admin-product-gallery" aria-labelledby="product-gallery-heading">
            <div className="admin-product-section-heading">
                <div>
                    <h4 id="product-gallery-heading">{t("adminProducts.galleryTitle")}</h4>
                    <p>{t("adminProducts.galleryHelp", { max: MAX_GALLERY_IMAGES })}</p>
                </div>
                <span className="admin-gallery-count">{gallery.length}/{MAX_GALLERY_IMAGES}</span>
            </div>

            <div className="admin-gallery-grid">
                {gallery.map((image, index) => (
                    <article
                        className={`admin-gallery-item${image.is_primary ? " is-primary" : ""}${draggedImageKey === image.key ? " is-dragging" : ""}`}
                        key={image.key}
                        draggable
                        onDragStart={(event) => {
                            setDraggedImageKey(image.key);
                            event.dataTransfer.effectAllowed = "move";
                            event.dataTransfer.setData("text/plain", image.key);
                        }}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={(event) => {
                            event.preventDefault();
                            const fromKey = event.dataTransfer.getData("text/plain") || draggedImageKey;
                            if (fromKey) onMoveImage(fromKey, image.key);
                            setDraggedImageKey(null);
                        }}
                        onDragEnd={() => setDraggedImageKey(null)}
                    >
                        <div className="admin-gallery-image-wrap">
                            <img src={image.preview_url || image.image_url} alt={t("adminProducts.photoAlt", { index: index + 1 })} />
                            <span className="admin-gallery-order">{String(index + 1).padStart(2, "0")}</span>
                            <button
                                type="button"
                                className="admin-gallery-remove"
                                onClick={() => onRemoveImage(image.key)}
                                aria-label={t("adminProducts.deletePhoto", { index: index + 1 })}
                            >
                                ×
                            </button>
                        </div>
                        <div className="admin-gallery-actions">
                            <div className="admin-gallery-order-actions">
                                <button
                                    type="button"
                                    onClick={() => index > 0 && onMoveImage(image.key, gallery[index - 1].key)}
                                    disabled={index === 0}
                                    aria-label={t("adminProducts.movePhotoUp", { index: index + 1 })}
                                >
                                    <ArrowIcon direction="up" size={14} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => index < gallery.length - 1 && onMoveImage(image.key, gallery[index + 1].key)}
                                    disabled={index === gallery.length - 1}
                                    aria-label={t("adminProducts.movePhotoDown", { index: index + 1 })}
                                >
                                    <ArrowIcon direction="down" size={14} />
                                </button>
                            </div>
                            <button
                                type="button"
                                className="admin-gallery-primary"
                                onClick={() => onSetPrimaryImage(image.key)}
                                disabled={image.is_primary}
                            >
                                {image.is_primary ? t("adminProducts.primaryImage") : t("adminProducts.makePrimary")}
                            </button>
                        </div>
                    </article>
                ))}
                {gallery.length < MAX_GALLERY_IMAGES && (
                    <label className="admin-gallery-add">
                        <span className="admin-gallery-add-icon">＋</span>
                        <strong>{t("common.addPhoto")}</strong>
                        <small>{t("common.photoFormat")}</small>
                        <input type="file" accept="image/*" multiple onChange={onAddImages} />
                    </label>
                )}
            </div>
        </section>
    );
}
