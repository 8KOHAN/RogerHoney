import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAdminCategories } from "../../../features/admin-categories/model/useAdminCategories";
import { CategoryManagement } from "../../../features/admin-categories/ui/CategoryManagement";
import { useAdminProducts } from "../../../features/admin-products/model/useAdminProducts";
import { ProductManagement } from "../../../features/admin-products/ui/ProductManagement";
import { CommentManagement } from "../../../features/comments/ui/CommentManagement";
import { ComplaintManagement } from "../../../features/admin-complaints/ui/ComplaintManagement";
import { CatalogTranslationAudit } from "../../../features/catalog-translation-audit/ui/CatalogTranslationAudit";
import "./AdminPage.css";

export function AdminPage() {
  const { t } = useTranslation();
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
  if (tab === "complaints") return <ComplaintManagement />;
  if (tab === "translations") return <CatalogTranslationAudit />;

  return (
    <section className="admin-overview">
      <div className="admin-overview-intro">
        <div>
          <span className="admin-kicker">{t("adminOverview.kicker")}</span>
          <h1>{t("adminOverview.greeting")}<span>.</span></h1>
          <p>{t("adminOverview.description")}</p>
        </div>
        <div className="admin-overview-emblem">
          <span>RH</span>
          <small>{t("adminOverview.emblem")}</small>
        </div>
      </div>
      {
        (products.error || categories.error) && (
          <div className="admin-alert" role="alert">{products.error || categories.error}</div>
        )
      }
      <div className="admin-stat-grid">
        <article className="admin-stat-card">
          <span>01 / {t("adminOverview.assortment")}</span>
          <strong>{products.isLoading ? "—" : products.products.length}</strong>
          <small>{t("adminOverview.productsInCatalog")}</small>
          <span className="admin-stat-symbol">◈</span>
        </article>
        <article className="admin-stat-card">
          <span>02 / {t("adminOverview.structure")}</span>
          <strong>{categories.isLoading ? "—" : categories.categories.length}</strong>
          <small>{t("adminOverview.categoriesCreated")}</small>
          <span className="admin-stat-symbol">⌘</span>
        </article>
        <article className="admin-stat-card">
          <span>03 / {t("adminOverview.media")}</span>
          <strong>{products.isLoading ? "—" : products.products.filter((product) => product.image_url).length}</strong>
          <small>{t("adminOverview.productsWithImage")}</small>
          <span className="admin-stat-symbol">▧</span>
        </article>
      </div>
      <div className="admin-overview-lower">
        <div className="admin-overview-card">
          <div className="admin-overview-card-heading">
            <div>
              <span className="admin-kicker">{t("adminOverview.quickActions")}</span>
              <h2>{t("adminOverview.whatToday")}</h2>
            </div>
          </div>
          <button type="button" className="admin-quick-action" onClick={() => navigate("/admin/?tab=products")}>
            <span>＋</span>
            <div>
              <strong>{t("adminOverview.addProduct")}</strong>
              <small>{t("adminOverview.addProductDescription")}</small>
            </div>
            <b><ArrowIcon direction="up-right" /></b>
          </button>
          <button type="button" className="admin-quick-action" onClick={() => navigate("/admin/?tab=categories")}>
            <span>⌘</span>
            <div>
              <strong>{t("adminOverview.createCategory")}</strong>
              <small>{t("adminOverview.createCategoryDescription")}</small>
            </div>
            <b><ArrowIcon direction="up-right" /></b>
          </button>
          <button type="button" className="admin-quick-action" onClick={() => navigate("/admin/?tab=translations")}>
            <span aria-hidden="true">文</span>
            <div>
              <strong>{t("adminOverview.reviewTranslations")}</strong>
              <small>{t("adminOverview.reviewTranslationsDescription")}</small>
            </div>
            <b><ArrowIcon direction="up-right" /></b>
          </button>
          <button type="button" className="admin-quick-action" onClick={() => navigate("/admin/?tab=comments")}>
            <span>✎</span>
            <div>
              <strong>{t("adminOverview.moderateComments")}</strong>
              <small>{t("adminOverview.moderateCommentsDescription")}</small>
            </div>
            <b><ArrowIcon direction="up-right" /></b>
          </button>
          <button type="button" className="admin-quick-action" onClick={() => navigate("/admin/?tab=complaints")}>
            <span>✉</span>
            <div>
              <strong>{t("adminOverview.viewComplaints")}</strong>
              <small>{t("adminOverview.viewComplaintsDescription")}</small>
            </div>
            <b><ArrowIcon direction="up-right" /></b>
          </button>
        </div>
        <div className="admin-overview-card admin-health-card">
          <span className="admin-kicker">{t("adminOverview.workPrinciple")}</span>
          <div className="admin-health-mark">✓</div>
          <h2>{t("adminOverview.serverStorage")}</h2>
          <p>{t("adminOverview.serverStorageDescription")}</p>
          <span className="admin-health-caption">{t("adminOverview.apiFirst")}</span>
        </div>
      </div>
    </section>
  );
}
