import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAdminCategories } from "../../../features/admin-categories/model/useAdminCategories";
import { CategoryManagement } from "../../../features/admin-categories/ui/CategoryManagement";
import { useAdminProducts } from "../../../features/admin-products/model/useAdminProducts";
import { ProductManagement } from "../../../features/admin-products/ui/ProductManagement";
import { CommentManagement } from "../../../features/comments/ui/CommentManagement";
import "./AdminPage.css";

export function AdminPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const tab = searchParams.get("tab") ?? "overview";
  const products = useAdminProducts();
  const categories = useAdminCategories();

  if (tab === "products") {
    return (
      <ProductManagement
        products={products.products}
        categories={categories.categories}
        isLoading={products.isLoading || categories.isLoading}
        isSaving={products.isSaving}
        error={products.error || categories.error}
        onClearError={() => { products.setError(""); categories.setError(""); }}
        onSave={products.save}
        onDelete={products.remove}
      />
    );
  }
  if (tab === "categories") {
    return (
      <CategoryManagement
        categories={categories.categories}
        isLoading={categories.isLoading}
        isSaving={categories.isSaving}
        error={categories.error}
        onClearError={() => categories.setError("")}
        onSave={categories.save}
        onDelete={categories.remove}
      />
    );
  }
  if (tab === "comments") return <CommentManagement />;

  return (
    <section className="admin-overview">
      <div className="admin-overview-intro">
        <div>
          <span className="admin-kicker">РОБОЧА ПАНЕЛЬ / 01</span>
          <h1>Доброго дня<span>.</span></h1>
          <p>Керуйте каталогом ROGER HONEY в одному місці. Зміни зберігаються на сервері та відображаються на сайті.</p>
        </div>
        <div className="admin-overview-emblem">
          <span>RH</span>
          <small>EST. WITH CARE</small>
        </div>
      </div>
      {
        (products.error || categories.error) && (
          <div className="admin-alert" role="alert">{products.error || categories.error}</div>
        )
      }
      <div className="admin-stat-grid">
        <article className="admin-stat-card">
          <span>01 / АСОРТИМЕНТ</span>
          <strong>{products.isLoading ? "—" : products.products.length}</strong>
          <small>Товарів у каталозі</small>
          <span className="admin-stat-symbol">◈</span>
        </article>
        <article className="admin-stat-card">
          <span>02 / СТРУКТУРА</span>
          <strong>{categories.isLoading ? "—" : categories.categories.length}</strong>
          <small>Категорій створено</small>
          <span className="admin-stat-symbol">⌘</span>
        </article>
        <article className="admin-stat-card">
          <span>03 / МЕДІА</span>
          <strong>{products.isLoading ? "—" : products.products.filter((product) => product.image_url).length}</strong>
          <small>Товарів із зображенням</small>
          <span className="admin-stat-symbol">▧</span>
        </article>
      </div>
      <div className="admin-overview-lower">
        <div className="admin-overview-card">
          <div className="admin-overview-card-heading">
            <div>
              <span className="admin-kicker">ШВИДКІ ДІЇ</span>
              <h2>Що зробимо сьогодні?</h2>
            </div>
          </div>
          <button type="button" className="admin-quick-action" onClick={() => navigate("/admin/?tab=products")}>
            <span>＋</span>
            <div>
              <strong>Додати товар</strong>
              <small>Назва, ціна, категорія та фото</small>
            </div>
            <b><ArrowIcon direction="up-right" /></b>
          </button>
          <button type="button" className="admin-quick-action" onClick={() => navigate("/admin/?tab=categories")}>
            <span>⌘</span>
            <div>
              <strong>Створити категорію</strong>
              <small>Впорядкувати каталог товарів</small>
            </div>
            <b><ArrowIcon direction="up-right" /></b>
          </button>
          <button type="button" className="admin-quick-action" onClick={() => navigate("/admin/?tab=comments")}>
            <span>✎</span>
            <div>
              <strong>Модерація коментарів</strong>
            <small>Редагування, видалення й керування доступом</small>
            </div>
            <b><ArrowIcon direction="up-right" /></b>
          </button>
        </div>
        <div className="admin-overview-card admin-health-card">
          <span className="admin-kicker">ПРИНЦИП РОБОТИ</span>
          <div className="admin-health-mark">✓</div>
          <h2>Дані зберігаються на сервері.</h2>
          <p>Фотографії передаються Django як файли, записуються в медіасховище, а база даних зберігає шлях до зображення.</p>
          <span className="admin-health-caption">НЕ LOCALSTORAGE · API FIRST</span>
        </div>
      </div>
    </section>
  );
}
