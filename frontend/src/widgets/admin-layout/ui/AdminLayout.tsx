import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { NavLink, Outlet, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../../features/auth/model/AuthProvider";
import "./AdminLayout.css";
import { UserAvatar } from "../../../shared/ui/data-display/UserAvatar";

const adminNavigation = [
  { label: "Огляд", tab: "overview", icon: "01" },
  { label: "Товари", tab: "products", icon: "02" },
  { label: "Категорії", tab: "categories", icon: "03" },
  { label: "Коментарі", tab: "comments", icon: "04" },
] as const;

export function AdminLayout() {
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
          <span>ROGER HONEY<small>CONTROL ROOM</small></span>
        </NavLink>
        <div className="admin-sidebar-label">РОБОЧИЙ ПРОСТІР</div>
        <nav className="admin-nav" aria-label="Навігація адміністратора">
          {
            adminNavigation.map((item) => (
              <NavLink
                key={item.tab}
                to={item.tab === "overview" ? "/admin/" : `/admin/?tab=${item.tab}`}
                end={item.tab === "overview"}
                className={currentTab === item.tab ? "admin-nav-link is-active" : "admin-nav-link"}
              >
                <span>{item.icon}</span>
                {item.label}
                <b aria-hidden="true"><ArrowIcon direction="up-right" /></b>
              </NavLink>
            ))
          }
        </nav>
        <div className="admin-sidebar-bottom">
          <UserAvatar background={user?.avatar_background} letter={user?.avatar_letter} size="small" />
          <div className="admin-user-copy">
            <strong>{user?.first_name || user?.username}</strong>
            <small>Адміністратор</small>
          </div>
          <button
            type="button"
            className="admin-signout"
            onClick={() => void handleLogout()}
            aria-label="Вийти із системи"
          ><ArrowIcon direction="up-right" /></button>
        </div>
      </aside>
      <div className="admin-main-column">
        <header className="admin-topbar">
          <div>
            <span>ROGER HONEY / ADMIN</span>
            <strong>Панель керування</strong>
          </div>
          <div className="admin-topbar-actions">
            <span className="admin-live-indicator">СИСТЕМА АКТИВНА</span>
            <NavLink to="/" className="admin-site-link">Відкрити сайт <ArrowIcon direction="up-right" /></NavLink>
          </div>
        </header>
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
