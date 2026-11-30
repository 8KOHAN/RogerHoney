import { useMemo, useState } from "react";
import type { Category } from "../../../entities/category/model/types";
import type { Product } from "../../../entities/product/model/types";
import type { ProductInput } from "../../../entities/product/model/types";
import { ProductForm } from "./ProductForm";
import { ProductTable } from "./ProductTable";
import "./ProductManagement.css";

type ProductManagementProps = {
  products: Product[];
  categories: Category[];
  isLoading: boolean;
  isSaving: boolean;
  error: string;
  onClearError: () => void;
  onSave: (input: ProductInput, productId?: number) => Promise<unknown>;
  onDelete: (productId: number) => Promise<void>;
};

export function ProductManagement(props: ProductManagementProps) {
  const { products, categories, isLoading, isSaving, error, onClearError, onSave, onDelete } = props;
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");
  const visibleProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("uk-UA");
    if (!query) return products;

    return products.filter((product) =>
      `${product.name} ${product.category_name}`.toLocaleLowerCase("uk-UA").includes(query),
    );
  }, [products, search]);

  const startCreate = () => { setEditingProduct(null); setFormOpen(true); onClearError(); };
  const startEdit = (product: Product) => { setEditingProduct(product); setFormOpen(true); onClearError(); };
  const deleteProduct = async (product: Product) => {
    if (!window.confirm(`Видалити товар «${product.name}»? Цю дію не можна скасувати.`)) return;
    try { await onDelete(product.id); } catch { /* The hook displays the API error above the table. */ }
  };

  return (
    <section className="admin-section-panel">
      <div className="admin-page-heading">
        <div>
          <span className="admin-kicker">УПРАВЛІННЯ КАТАЛОГОМ</span>
          <h1>Товари<span>.</span></h1>
          <p>Редагуйте асортимент, ціни та фотографії, що відображаються на сайті.</p>
        </div>
        <button type="button" className="admin-button admin-button--primary" onClick={startCreate}>＋ Додати товар</button>
      </div>
      {
        error && (
          <div className="admin-alert" role="alert">{error}</div>
        )
      }
      {
        categories.length === 0 && !isLoading && (
          <div className="admin-notice">Щоб додати товар, спочатку створіть категорію у розділі «Категорії».</div>
        )
      }
      {
        formOpen ?
          <ProductForm
            product={editingProduct}
            categories={categories}
            isSaving={isSaving}
            onCancel={() => setFormOpen(false)}
            onSave={onSave}
          />
          :
          <div className="admin-data-panel">
            <div className="admin-data-toolbar">
              <div>
                <strong>Усі товари</strong>
                <span>{products.length} позицій</span>
              </div>
              <label className="admin-search">
                <span aria-hidden="true">⌕</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Пошук товару…"
                  aria-label="Пошук товарів"
                />
              </label>
            </div>
            <ProductTable
              products={visibleProducts}
              isLoading={isLoading}
              onEdit={startEdit}
              onDelete={(product) => void deleteProduct(product)}
            />
          </div>
      }
    </section>
  );
}
