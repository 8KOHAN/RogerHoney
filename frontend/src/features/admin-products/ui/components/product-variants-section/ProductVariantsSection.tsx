import { useTranslation } from "react-i18next";
import type { VariantDraft } from "../product-form/model/types";
import { PRICE_STEP } from "../product-form/lib/productFormHelpers";
import { ArrowIcon } from "../../../../../shared/ui/icons/ArrowIcon";
import { NumericStepper } from "../../../../../shared/ui/numeric-stepper/NumericStepper";
import "./ProductVariantsSection.css";

type ProductVariantsSectionProps = {
  variants: VariantDraft[];
  variantUnit: string;
  onVariantUnitChange: (unit: string) => void;
  onSortAscending: () => void;
  onAddVariant: () => void;
  onRemoveVariant: (key: string) => void;
  onMoveVariant: (key: string, direction: -1 | 1) => void;
  onUpdateVariant: (key: string, field: "amount" | "price", value: string) => void;
};

export function ProductVariantsSection({
  variants,
  variantUnit,
  onVariantUnitChange,
  onSortAscending,
  onAddVariant,
  onRemoveVariant,
  onMoveVariant,
  onUpdateVariant,
}: ProductVariantsSectionProps) {
  const { t } = useTranslation();

  return (
    <section className="admin-product-variants" aria-labelledby="product-variants-heading">
      <div className="admin-product-section-heading">
        <div>
          <h4 id="product-variants-heading">{t("adminProducts.variantsTitle")}</h4>
          <p>{t("adminProducts.variantsHelp")}</p>
        </div>
        <div className="admin-variant-heading-actions">
          <button type="button" className="admin-button admin-button--quiet" onClick={onSortAscending}>
            {t("adminProducts.sortAscending")}
          </button>
          <button type="button" className="admin-button admin-button--quiet" onClick={onAddVariant}>
            ＋ {t("adminProducts.addVariant")}
          </button>
        </div>
      </div>

      <div className="admin-variant-common">
        <label className="admin-field">
          <span>{t("adminProducts.unit")} *</span>
          <input
            value={variantUnit}
            onChange={(event) => onVariantUnitChange(event.target.value)}
            placeholder={t("adminProducts.unitPlaceholder")}
            maxLength={20}
            required
          />
        </label>
        <span>{t("adminProducts.sharedUnit")}</span>
      </div>

      <div className="admin-variant-list">
        {variants.map((variant, index) => (
          <article className="admin-variant-card" key={variant.key}>
            <div className="admin-variant-card-heading">
              <div className="admin-variant-order-controls">
                <span>{t("adminProducts.variantLabel", { index: String(index + 1).padStart(2, "0") })}</span>
                <div className="admin-variant-order-actions" aria-label={t("adminProducts.variantOrder", { index: index + 1 })}>
                  <button
                    type="button"
                    onClick={() => onMoveVariant(variant.key, -1)}
                    disabled={index === 0}
                    aria-label={t("adminProducts.moveUp", { index: index + 1 })}
                    title={t("adminProducts.moveUp", { index: index + 1 })}
                  >
                    <ArrowIcon direction="up" size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMoveVariant(variant.key, 1)}
                    disabled={index === variants.length - 1}
                    aria-label={t("adminProducts.moveDown", { index: index + 1 })}
                    title={t("adminProducts.moveDown", { index: index + 1 })}
                  >
                    <ArrowIcon direction="down" size={14} />
                  </button>
                </div>
              </div>
              <button
                type="button"
                className="admin-text-danger"
                onClick={() => onRemoveVariant(variant.key)}
                aria-label={t("adminProducts.deleteVariant", { index: index + 1 })}
                disabled={variants.length === 1}
              >
                {t("adminProducts.remove")}
              </button>
            </div>

            <div className="admin-variant-fields">
              <label className="admin-field">
                <span>{t("adminProducts.quantity")} *</span>
                <NumericStepper
                  min={0.001}
                  step="any"
                  stepAmount={1}
                  value={variant.amount}
                  onChange={(value) => onUpdateVariant(variant.key, "amount", value)}
                  ariaLabel={t("adminProducts.quantityAria", { index: index + 1 })}
                  increaseLabel={t("adminProducts.increaseQuantity", { index: index + 1 })}
                  decreaseLabel={t("adminProducts.decreaseQuantity", { index: index + 1 })}
                  placeholder="500"
                  required
                />
              </label>
              <label className="admin-field admin-variant-price-field">
                <span>{t("adminProducts.price")} *</span>
                <NumericStepper
                  min={0.01}
                  step={0.01}
                  stepAmount={PRICE_STEP}
                  value={variant.price}
                  onChange={(value) => onUpdateVariant(variant.key, "price", value)}
                  ariaLabel={t("adminProducts.priceAria", { index: index + 1 })}
                  increaseLabel={t("adminProducts.increasePrice")}
                  decreaseLabel={t("adminProducts.decreasePrice")}
                  required
                />
              </label>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
