import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { NavLink, Outlet, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../../features/auth/model/AuthProvider";
import "./AdminLayout.css";
import { UserAvatar } from "../../../shared/ui/data-display/UserAvatar";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "../../../shared/i18n/ui/LanguageSwitcher";

const adminNavigation = [
  { labelKey: "adminLayout.overview", tab: "overview", icon: "01" },
  { labelKey: "adminLayout.products", tab: "products", icon: "02" },
  { labelKey: "adminLayout.categories", tab: "categories", icon: "03" },
  { labelKey: "adminLayout.comments", tab: "comments", icon: "04" },
  { labelKey: "adminLayout.complaints", tab: "complaints", icon: "05" },
] as const;

export function AdminLayout() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const currentTab = searchParams.get("tab") ?? "overview";

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch {
      // Keep the admin screen open so the user can retry if the server is unavailable.
    }
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <NavLink to="/admin/" className="admin-brand" end>
          <span className="admin-brand-mark">RH</span>
          <span>ROGER HONEY<small>{t("adminLayout.brandSubtitle")}</small></span>
        </NavLink>
        <div className="admin-sidebar-label">{t("adminLayout.workspace")}</div>
        <nav className="admin-nav" aria-label={t("nav.adminAria")}>
          {
            adminNavigation.map((item) => (
              <NavLink
                key={item.tab}
                to={item.tab === "overview" ? "/admin/" : `/admin/?tab=${item.tab}`}
                end={item.tab === "overview"}
                className={currentTab === item.tab ? "admin-nav-link is-active" : "admin-nav-link"}
              >
                <span>{item.icon}</span>
                {t(item.labelKey)}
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
