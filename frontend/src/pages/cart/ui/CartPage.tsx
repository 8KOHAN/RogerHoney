import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import type { CartItem } from "../../../features/cart/model/CartProvider";
import { useCart } from "../../../features/cart/model/CartProvider";
import { formatPrice } from "../../../entities/product/lib/formatPrice";
import { normalizeLanguage } from "../../../shared/i18n";
import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import "./CartPage.css";

function formatAmount(value: string, language: string): string {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return value;
  const locale = normalizeLanguage(language) === "uk" ? "uk-UA" : "en-US";
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format(amount);
}

function CartItemRow({ item }: { item: CartItem }) {
  const { t, i18n } = useTranslation();
  const { updateQuantity, removeItem } = useCart();
  const variantLabel = item.variantAmount && item.variantUnit
    ? `${formatAmount(item.variantAmount, i18n.resolvedLanguage ?? i18n.language)} ${item.variantUnit}`
    : "";

  return (
    <article className="cart-item">
      <Link className="cart-item-image" to={`/products/${item.productId}/`} aria-label={item.productName}>
        {item.imageUrl ? (
          <img src={item.imageUrl} alt="" loading="lazy" decoding="async" />
        ) : (
          <span aria-hidden="true">RH</span>
        )}
      </Link>
      <div className="cart-item-details">
        <div className="cart-item-heading">
          <div>
            <Link className="cart-item-name" to={`/products/${item.productId}/`}>{item.productName}</Link>
            {variantLabel && <span className="cart-item-variant">{variantLabel}</span>}
            <span className="cart-item-unit-price">{formatPrice(item.unitPrice, i18n.resolvedLanguage)} {t("cart.perItem")}</span>
          </div>
          <button
            className="cart-item-remove"
            type="button"
            aria-label={t("cart.removeItemAria", { name: item.productName })}
            title={t("cart.remove")}
            onClick={() => removeItem(item.key)}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <div className="cart-item-footer">
          <div className="cart-quantity-stepper" aria-label={t("cart.quantityAria", { name: item.productName })}>
            <button
              type="button"
              onClick={() => updateQuantity(item.key, item.quantity - 1)}
              disabled={item.quantity <= 1}
              aria-label={t("cart.decreaseQuantity")}
            >−</button>
            <output aria-live="polite">{item.quantity}</output>
            <button
              type="button"
              onClick={() => updateQuantity(item.key, item.quantity + 1)}
              disabled={item.quantity >= 99}
              aria-label={t("cart.increaseQuantity")}
            >+</button>
          </div>
          <strong className="cart-item-total">{formatPrice(item.unitPrice * item.quantity, i18n.resolvedLanguage)}</strong>
        </div>
      </div>
    </article>
  );
}

export function CartPage() {
  const { t, i18n } = useTranslation();
  const { items, itemCount, subtotal, clearCart } = useCart();

  const handleClearCart = () => {
    if (window.confirm(t("cart.clearConfirm"))) clearCart();
  };

  return (
    <section className="cart-section" aria-labelledby="cart-section-title">
      <div className="wrap">
        <header className="cart-section-heading">
          <h1 id="cart-section-title">{t("nav.cart")}</h1>
          {items.length > 0 && (
            <button className="cart-clear-button" type="button" onClick={handleClearCart}>
              {t("cart.clearCart")}
            </button>
          )}
        </header>

        {items.length === 0 ? (
          <div className="cart-empty-state">
            <span className="cart-empty-mark" aria-hidden="true">
              <svg viewBox="0 0 64 64" fill="none">
                <path d="M9 13h7l5 29h27l7-21H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="26" cy="51" r="3" fill="currentColor" />
                <circle cx="45" cy="51" r="3" fill="currentColor" />
                <path d="M28 27h13M34.5 20.5v13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </span>
            <h3>{t("cart.emptyTitle")}</h3>
            <p>{t("cart.emptyDescription")}</p>
            <Link className="button button-honey" to="/products/">
              {t("cart.openCatalog")} <span><ArrowIcon direction="up-right" /></span>
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-items-list" aria-label={t("cart.itemsAria")}>
              {items.map((item) => <CartItemRow key={item.key} item={item} />)}
            </div>

            <aside className="cart-summary" aria-labelledby="cart-summary-title">
              <span className="cart-summary-kicker">{t("cart.summaryLabel")}</span>
              <h3 id="cart-summary-title">{t("cart.summaryTitle")}</h3>
              <div className="cart-summary-line">
                <span>{t("cart.products", { count: itemCount })}</span>
                <span>{formatPrice(subtotal, i18n.resolvedLanguage)}</span>
              </div>
              <div className="cart-summary-total">
                <span>{t("cart.subtotal")}</span>
                <strong>{formatPrice(subtotal, i18n.resolvedLanguage)}</strong>
              </div>
              <Link className="button button-honey cart-contact-button" to="/contacts/">
                {t("cart.contactToOrder")} <span><ArrowIcon direction="up-right" /></span>
              </Link>
              <p className="cart-summary-note">{t("cart.orderNote")}</p>
              <Link className="cart-continue-link" to="/products/">
                <ArrowIcon direction="left" size={15} /> {t("cart.continueShopping")}
              </Link>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
