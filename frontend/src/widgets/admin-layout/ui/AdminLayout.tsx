import { useEffect, useState } from "react";
import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { AdminNavigationIcon } from "../../../shared/ui/icons/AdminNavigationIcon";
import { NavLink, Outlet, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../../features/auth/model/AuthProvider";
import "./AdminLayout.css";
import { UserAvatar } from "../../../shared/ui/data-display/UserAvatar";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "../../../shared/i18n/ui/LanguageSwitcher";

const adminNavigation = [
  { labelKey: "adminLayout.overview", tab: "overview", icon: "overview" },
  { labelKey: "adminLayout.products", tab: "products", icon: "products" },
  { labelKey: "adminLayout.categories", tab: "categories", icon: "categories" },
  { labelKey: "adminLayout.translations", tab: "translations", icon: "translations" },
  { labelKey: "adminLayout.comments", tab: "comments", icon: "comments" },
  { labelKey: "adminLayout.complaints", tab: "complaints", icon: "complaints" },
] as const;

const SIDEBAR_STORAGE_KEY = "rogerHoneyAdminSidebarCollapsed";

function getInitialSidebarState() {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function AdminLayout() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const currentTab = searchParams.get("tab") ?? "overview";
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(getInitialSidebarState);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(isSidebarCollapsed));
    } catch {
      // The navigation remains usable even when browser storage is unavailable.
    }
  }, [isSidebarCollapsed]);

  const handleLogout = async () => {
    // The admin area requires authentication, so leave it for the public site first.
    // This prevents the authentication guard from redirecting to the login page.
    navigate("/", { replace: true });

    try {
      await logout();
    } catch {
      // Restore the admin screen if the logout request fails.
      navigate("/admin/", { replace: true });
    }
  };

  return (
    <div className={isSidebarCollapsed ? "admin-shell is-sidebar-collapsed" : "admin-shell"}>
      <aside className="admin-sidebar">
        <div className="admin-sidebar-header">
          <NavLink to="/admin/" className="admin-brand" end aria-label={t("adminLayout.title")}>
            <span className="admin-brand-mark">RH</span>
            <span className="admin-brand-copy">ROGER HONEY<small>{t("adminLayout.brandSubtitle")}</small></span>
          </NavLink>
          <button
            type="button"
            className="admin-sidebar-toggle"
            onClick={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
            aria-label={t(isSidebarCollapsed ? "adminLayout.expandSidebar" : "adminLayout.collapseSidebar")}
            aria-expanded={!isSidebarCollapsed}
            aria-controls="admin-primary-navigation"
            title={t(isSidebarCollapsed ? "adminLayout.expandSidebar" : "adminLayout.collapseSidebar")}
          >
            <ArrowIcon direction={isSidebarCollapsed ? "right" : "left"} size={17} />
          </button>
        </div>
        <div className="admin-sidebar-label">{t("adminLayout.workspace")}</div>
        <nav id="admin-primary-navigation" className="admin-nav" aria-label={t("nav.adminAria")}>
          {
            adminNavigation.map((item) => (
              <NavLink
                key={item.tab}
                to={item.tab === "overview" ? "/admin/" : `/admin/?tab=${item.tab}`}
                end={item.tab === "overview"}
                className={currentTab === item.tab ? "admin-nav-link is-active" : "admin-nav-link"}
                title={t(item.labelKey)}
              >
                <span className="admin-nav-icon-wrap"><AdminNavigationIcon name={item.icon} /></span>
                <span className="admin-nav-label">{t(item.labelKey)}</span>
                <b aria-hidden="true"><ArrowIcon direction="up-right" /></b>
              </NavLink>
            ))
          }
        </nav>
        <div className="admin-sidebar-bottom">
          <UserAvatar background={user?.avatar_background} letter={user?.avatar_letter} size="small" />
          <div className="admin-user-copy">
            <strong>{user?.first_name || user?.username}</strong>
            <small>{t("adminLayout.administrator")}</small>
          </div>
          <button
            type="button"
            className="admin-signout"
            onClick={() => void handleLogout()}
            aria-label={t("adminLayout.signOut")}
            title={t("adminLayout.signOut")}
          ><ArrowIcon direction="up-right" /></button>
        </div>
      </aside>
      <div className="admin-main-column">
        <header className="admin-topbar">
          <div>
            <span>ROGER HONEY / {t("adminLayout.adminLabel")}</span>
            <strong>{t("adminLayout.title")}</strong>
          </div>
          <div className="admin-topbar-actions">
            <span className="admin-live-indicator">{t("adminLayout.systemActive")}</span>
            <LanguageSwitcher />
            <NavLink to="/" className="admin-site-link">{t("adminLayout.openSite")} <ArrowIcon direction="up-right" /></NavLink>
          </div>
        </header>
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
