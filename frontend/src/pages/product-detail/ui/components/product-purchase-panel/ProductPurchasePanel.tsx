import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { Product, ProductVariant } from "../../../../../entities/product/model/types";
import { formatPrice } from "../../../../../entities/product/lib/formatPrice";
import { normalizeLanguage } from "../../../../../shared/i18n";
import { ArrowIcon } from "../../../../../shared/ui/icons/ArrowIcon";
import "./ProductPurchasePanel.css";

type ProductPurchasePanelProps = {
    product: Product;
};

function getAvailableVariants(product: Product): ProductVariant[] {
    return [...(product.variants ?? [])].sort((left, right) => left.sort_order - right.sort_order);
}

function formatAmount(value: string, language: string): string {
    const amount = Number(value);
    if (!Number.isFinite(amount)) return value;
    const locale = normalizeLanguage(language) === "uk" ? "uk-UA" : "en-US";
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format(amount);
}

export function ProductPurchasePanel({ product }: ProductPurchasePanelProps) {
    const { t, i18n } = useTranslation();
    const availableVariants = getAvailableVariants(product);
    const [selectedVariantId, setSelectedVariantId] = useState<number | null>(availableVariants[0]?.id ?? null);
    const [quantity, setQuantity] = useState(1);
    const selectedVariant = availableVariants.find((variant) => variant.id === selectedVariantId) ?? availableVariants[0];
    const unitPrice = Number(selectedVariant?.price ?? product.price ?? 0);
    const totalPrice = unitPrice * quantity;
    const amountLocale = normalizeLanguage(i18n.resolvedLanguage ?? i18n.language);

    return (
        <aside className="product-purchase-panel" aria-label={t("productDetail.purchaseAria")}>
            <div className="product-purchase-heading">
                <span className="product-purchase-kicker">{t("productDetail.yourChoice")}</span>
                <h2>{t("productDetail.chooseVariant")}</h2>
                <p>{t("productDetail.chooseVariantBody")}</p>
            </div>

            {availableVariants.length > 0 ? (
                <div className={`product-detail-variant-options${availableVariants.length === 1 ? " is-single" : ""}`}>
                    {availableVariants.map((variant) => (
                        <button
                            type="button"
                            key={variant.id}
                            className={variant.id === selectedVariant?.id ? "is-selected" : ""}
                            onClick={() => setSelectedVariantId(variant.id)}
                            aria-pressed={variant.id === selectedVariant?.id}
                        >
                            <span className="product-variant-radio" aria-hidden="true" />
                            <span className="product-variant-details">
                                <span>{formatAmount(variant.amount, amountLocale)} {variant.unit}</span>
                                <strong>{formatPrice(variant.price, i18n.resolvedLanguage)}</strong>
                            </span>
                            {variant.id === selectedVariant?.id && (
                                <span className="product-variant-selected">{t("productDetail.selected")}</span>
                            )}
                        </button>
                    ))}
                </div>
            ) : (
                <div className="product-detail-single-price">
                    <span>{t("productDetail.price")}</span>
                    <strong>{formatPrice(product.price, i18n.resolvedLanguage)}</strong>
                </div>
            )}

            <div className="product-purchase-divider" />
            <div className="product-detail-quantity">
                <div>
                    <strong>{t("productDetail.quantity")}</strong>
                    <span>{t("productDetail.quantityHelp")}</span>
                </div>
                <div className="product-detail-quantity-stepper" aria-label={t("productDetail.quantityAria")}>
                    <button
                        type="button"
                        onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                        disabled={quantity <= 1}
                        aria-label={t("productDetail.decreaseQuantity")}
                    >
                        −
                    </button>
                    <output aria-live="polite">{quantity}</output>
                    <button
                        type="button"
                        onClick={() => setQuantity((current) => current + 1)}
                        aria-label={t("productDetail.increaseQuantity")}
                    >
                        +
                    </button>
                </div>
            </div>

            <div className="product-detail-total" aria-live="polite">
                <span>{quantity > 1 ? t("productDetail.totalFor", { quantity }) : t("productDetail.total")}</span>
                <strong>{formatPrice(totalPrice, i18n.resolvedLanguage)}</strong>
            </div>
            <Link className="button button-honey product-detail-contact" to="/contacts/">
                {t("productDetail.order")} <span><ArrowIcon direction="up-right" /></span>
            </Link>
            <p className="product-detail-note">{t("productDetail.availability")}</p>
        </aside>
    );
}
