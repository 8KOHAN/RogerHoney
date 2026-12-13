import { useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "../features/auth/model/AuthProvider";
import { LoginPage } from "../pages/login/ui/LoginPage";
import { RegisterPage } from "../pages/register/ui/RegisterPage";
import { AboutPage } from "../pages/about/ui/AboutPage";
import { CategoriesPage } from "../pages/categories/ui/CategoriesPage";
import { ComplaintPage } from "../pages/complaint/ui/ComplaintPage";
import { ContactsPage } from "../pages/contacts/ui/ContactsPage";
import { HomePage } from "../pages/home/ui/HomePage";
import { AdminPage } from "../pages/admin/ui/AdminPage";
import { AccountPage } from "../pages/account/ui/AccountPage";
import { ProductDetailPage } from "../pages/product-detail/ui/ProductDetailPage";
import { ProductsPage } from "../pages/products/ui/ProductPage";
import { AdminLayout } from "../widgets/admin-layout/ui/AdminLayout";
import { SiteLayout } from "../widgets/site-layout/ui/SiteLayout";

function LoadingScreen() {
  const { t } = useTranslation();

  return (
    <div className="loading-screen">
      <span className="brand-icon" aria-hidden="true">RH</span>
      <p>{t("common.loadingApp")}</p>
    </div>
  );
}

function RequireAuthentication() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return (
    <Outlet />
  );
}

function RequireAdmin() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingScreen />;
  if (user?.role !== "admin") return <Navigate to="/" replace />;
  return (
    <Outlet />
  );
}

function GuestOnly({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingScreen />;
  if (user) return <Navigate to="/" replace />;
  return children;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => window.scrollTo({ top: 0, behavior: "auto" }), [pathname]);
  return null;
}

export function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
        <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
        <Route element={<RequireAuthentication />}>
          <Route element={<SiteLayout />}>
            <Route index element={<HomePage />} />
            <Route path="about/" element={<AboutPage />} />
            <Route path="contacts/" element={<ContactsPage />} />
            <Route path="account/" element={<AccountPage />} />
            <Route path="contact/" element={<ContactsPage />} />
            <Route path="products/" element={<ProductsPage />} />
            <Route path="products/categories/" element={<CategoriesPage />} />
            <Route path="products/:id/" element={<ProductDetailPage />} />
            <Route path="complaint/" element={<ComplaintPage />} />
          </Route>
          <Route element={<RequireAdmin />}>
            <Route path="admin/" element={<AdminLayout />}>
              <Route index element={<AdminPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
