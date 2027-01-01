import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { Product, ProductVariant } from "../../../../../entities/product/model/types";
import { formatPrice } from "../../../../../entities/product/lib/formatPrice";
import { normalizeLanguage } from "../../../../../shared/i18n";
import { getLocalizedProduct } from "../../../../../entities/product/lib/getLocalizedProduct";
import { useCart } from "../../../../../features/cart/model/CartProvider";
import "./ProductPurchasePanel.css";

type ProductPurchasePanelProps = {
    product: Product;
};

function getAvailableVariants(product: Product): ProductVariant[] {
    return [...(product.variants ?? [])]
        .filter((variant) => variant.is_active !== false)
        .sort((left, right) => left.sort_order - right.sort_order);
}

function formatAmount(value: string, language: string): string {
    const amount = Number(value);
    if (!Number.isFinite(amount)) return value;
    const locale = normalizeLanguage(language) === "uk" ? "uk-UA" : "en-US";
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format(amount);
}

export function ProductPurchasePanel({ product }: ProductPurchasePanelProps) {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const { addItem, ensureItemQuantity } = useCart();
    const localizedProduct = getLocalizedProduct(product, i18n.resolvedLanguage);
    const [wasAdded, setWasAdded] = useState(false);
    const addedFeedbackTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (addedFeedbackTimeout.current !== null) {
                clearTimeout(addedFeedbackTimeout.current);
            }
        };
    }, []);

    const resetAddedFeedback = () => {
        if (addedFeedbackTimeout.current !== null) {
            clearTimeout(addedFeedbackTimeout.current);
            addedFeedbackTimeout.current = null;
        }
        setWasAdded(false);
    };

    const showAddedFeedback = () => {
        if (addedFeedbackTimeout.current !== null) {
            clearTimeout(addedFeedbackTimeout.current);
        }
        setWasAdded(true);
        addedFeedbackTimeout.current = setTimeout(() => {
            setWasAdded(false);
            addedFeedbackTimeout.current = null;
        }, 1600);
    };
    const availableVariants = getAvailableVariants(product);
    const [selectedVariantId, setSelectedVariantId] = useState<number | null>(availableVariants[0]?.id ?? null);
    const [quantity, setQuantity] = useState(1);
    const selectedVariant = availableVariants.find((variant) => variant.id === selectedVariantId) ?? availableVariants[0];
    const unitPrice = Number(selectedVariant?.price ?? product.price ?? 0);
    const totalPrice = unitPrice * quantity;
    const amountLocale = normalizeLanguage(i18n.resolvedLanguage ?? i18n.language);

    const handleAddToCart = () => {
        addItem(product, selectedVariant ?? null, localizedProduct.name, quantity);
        showAddedFeedback();
    };

    const handleCheckout = () => {
        ensureItemQuantity(product, selectedVariant ?? null, localizedProduct.name, quantity);
        navigate("/cart/");
    };

    return (
        <aside className="product-purchase-panel" aria-label={t("productDetail.purchaseAria")}>
            <div className="product-purchase-heading">
                <h2>{t("productDetail.chooseVariant")}</h2>
            </div>

            {availableVariants.length > 0 ? (
                <div className={`product-detail-variant-options${availableVariants.length === 1 ? " is-single" : ""}`}>
                    {availableVariants.map((variant) => (
                        <button
                            type="button"
                            key={variant.id}
                            className={variant.id === selectedVariant?.id ? "is-selected" : ""}
                            onClick={() => {
                                setSelectedVariantId(variant.id);
                                resetAddedFeedback();
                            }}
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
                </div>
                <div className="product-detail-quantity-stepper" aria-label={t("productDetail.quantityAria")}>
                    <button
                        type="button"
                        onClick={() => {
                            setQuantity((current) => Math.max(1, current - 1));
                            resetAddedFeedback();
                        }}
                        disabled={quantity <= 1}
                        aria-label={t("productDetail.decreaseQuantity")}
                    >
                        −
                    </button>
                    <output aria-live="polite">{quantity}</output>
                    <button
                        type="button"
                        onClick={() => {
                            setQuantity((current) => Math.min(99, current + 1));
                            resetAddedFeedback();
                        }}
                        disabled={quantity >= 99}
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
            <div className="product-detail-actions">
                <button
                    className="button button-honey product-detail-checkout"
                    type="button"
                    onClick={handleCheckout}
                >
                    {t("cart.addAndCheckout")}
                    <svg className="product-detail-checkout-arrow" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                        <path d="M4.5 15.5 15.5 4.5M7 4.5h8.5V13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </button>
                <button
                    className={`button product-detail-add-button${wasAdded ? " is-added" : ""}`}
                    type="button"
                    onClick={handleAddToCart}
                    aria-label={wasAdded ? t("cart.addedToCartAria") : t("cart.addToCartAria")}
                    title={wasAdded ? t("cart.addedToCartAria") : t("cart.addToCartAria")}
                >
                    <svg className="product-detail-add-button-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path className="product-detail-add-plus-glyph" d="M8 3.5v9M3.5 8h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        <path className="product-detail-add-check-glyph" d="m3.5 8.2 3 3L12.5 5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {wasAdded ? t("cart.addedToCart") : t("cart.addToCart")}
                </button>
            </div>
            <p className="product-detail-note">{t("productDetail.availability")}</p>
        </aside>
    );
}
