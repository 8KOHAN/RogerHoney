import type { Product } from "../../../entities/product/model/types";
import { formatPrice } from "../../../entities/product/lib/formatPrice";

type ProductTableProps = {
  products: Product[];
  isLoading: boolean;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
};

export function ProductTable({ products, isLoading, onEdit, onDelete }: ProductTableProps) {
  if (isLoading) return <div className="admin-empty-state">Завантажуємо товари…</div>;
  if (!products.length) return (
    <div className="admin-empty-state">
      <strong>Каталог поки порожній.</strong>
      <span>Додайте перший товар, щоб він з'явився на сайті.</span>
    </div>
  );

  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>ТОВАР</th>
            <th>КАТЕГОРІЯ</th>
            <th>ФАСУВАННЯ</th>
            <th>ЦІНА</th>
            <th>ДІЇ</th>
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
                    {variants.length ? `${variants.length} ${variants.length === 1 ? "варіант" : variants.length < 5 ? "варіанти" : "варіантів"}` : "Без варіантів"}
                  </span>
                </td>
                <td><strong className="admin-price">{hasRange ? `Від ${formatPrice(product.price)}` : formatPrice(product.price)}</strong></td>
                <td>
                  <div className="admin-row-actions">
                    <button type="button" onClick={() => onEdit(product)}>Редагувати</button>
                    <button type="button" className="is-danger" onClick={() => onDelete(product)}>Видалити</button>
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
