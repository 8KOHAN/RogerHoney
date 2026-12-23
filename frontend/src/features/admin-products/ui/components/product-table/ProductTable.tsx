import type { Product } from "../../../../../entities/product/model/types";
import { useTranslation } from "react-i18next";
import "./ProductTable.css";
import { formatPrice } from "../../../../../entities/product/lib/formatPrice";

type ProductTableProps = {
  products: Product[];
  isLoading: boolean;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
};

export function ProductTable({ products, isLoading, onEdit, onDelete }: ProductTableProps) {
  const { t, i18n } = useTranslation();
  if (isLoading) return <div className="admin-empty-state">{t("adminProducts.loading")}</div>;
  if (!products.length) return (
    <div className="admin-empty-state">
      <strong>{t("adminProducts.emptyTitle")}</strong>
      <span>{t("adminProducts.emptyBody")}</span>
    </div>
  );

  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>{t("adminProducts.tableProduct")}</th>
            <th>{t("adminProducts.tableCategory")}</th>
            <th>{t("adminProducts.tableVariant")}</th>
            <th>{t("adminProducts.tablePrice")}</th>
            <th>{t("adminProducts.tableActions")}</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => {
            const variants = product.variants ?? [];
            const hasRange = variants.length > 1;
            return (
              <tr key={product.id}>
                <td>
                  <div className="admin-product-cell">
                    {product.image_url ? <img src={product.image_url} alt="" /> : <span className="admin-product-placeholder">RH</span>}
                    <span>
                      <strong>{product.name}</strong>
                      <small>#{product.id}</small>
                    </span>
                  </div>
                </td>
                <td><span className="admin-table-muted">{product.category_name}</span></td>
                <td>
                  <span className="admin-table-muted">
                    {variants.length ? t("adminProducts.variantCount", { count: variants.length }) : t("adminProducts.noVariants")}
                  </span>
                </td>
                <td><strong className="admin-price">{hasRange ? t("adminProducts.fromPrice", { price: formatPrice(product.price, i18n.resolvedLanguage) }) : formatPrice(product.price, i18n.resolvedLanguage)}</strong></td>
                <td>
                  <div className="admin-row-actions">
                    <button type="button" onClick={() => onEdit(product)}>{t("common.edit")}</button>
                    <button type="button" className="is-danger" onClick={() => onDelete(product)}>{t("common.delete")}</button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
