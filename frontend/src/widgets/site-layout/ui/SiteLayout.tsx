import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import "./SiteLayout.css";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "../../../shared/i18n/ui/LanguageSwitcher";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../features/auth/model/AuthProvider";
import { publicNavigation } from "../../../shared/config/navigation";
import { UserAvatar } from "../../../shared/ui/data-display/UserAvatar";
import { useCart } from "../../../features/cart/model/CartProvider";

function Brand({ footer = false }: { footer?: boolean }) {
  const { t } = useTranslation();

  return (
    <Link
      to="/"
      className={`brand${footer ? " brand-footer" : ""}`}
      aria-label={t("nav.brandHome")}
    >
      <span className="brand-icon" aria-hidden="true">
        <svg viewBox="0 0 50 50" fill="none">
          <path d="M25 3L45 14.5V37L25 48L5 37V14.5L25 3Z" stroke="currentColor" strokeWidth="1.5" />
          <path d="M25 12L36 18.5V31L25 37.5L14 31V18.5L25 12Z" fill="currentColor" />
          <circle
            cx="25"
            cy="25"
            r="3"
            fill="#150e08"
          />
        </svg>
      </span>
      <span className="brand-text">ROGER <span>HONEY</span><small>{t("common.brandTagline")}</small></span>
    </Link>
  );
}

export function SiteLayout() {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const { user, isLoading, logout } = useAuth();
  const { itemCount } = useCart();
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const profileMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
    setProfileMenuOpen(false);
    document.documentElement.classList.add("js");
    const header = document.querySelector<HTMLElement>("[data-header]");
    const progressBar = document.querySelector<HTMLElement>("[data-scroll-progress]");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateScrollState = () => {
      const root = document.documentElement;
      const scrollTop = window.scrollY || root.scrollTop || 0;
      const scrollableHeight = root.scrollHeight - window.innerHeight;
      const progress = scrollableHeight > 0 ? scrollTop / scrollableHeight : 0;
      header?.classList.toggle("is-scrolled", scrollTop > 24);
      if (progressBar) progressBar.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
    };
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState, { passive: true });

    const canAnimate = !reduceMotion.matches && "IntersectionObserver" in window;
    const observer = canAnimate
      ? new IntersectionObserver((entries, activeObserver) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          activeObserver.unobserve(entry.target);
        });
      }, { rootMargin: "0px 0px -7% 0px", threshold: 0.08 })
      : null;

    const observeReveals = (container: ParentNode) => {
      container.querySelectorAll<HTMLElement>(".reveal:not(.is-visible)").forEach((element) => {
        if (observer) observer.observe(element);
        else element.classList.add("is-visible");
      });
    };
    observeReveals(document);
    const mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => mutation.addedNodes.forEach((node) => {
        if (!(node instanceof HTMLElement)) return;
        if (node.matches(".reveal:not(.is-visible)")) {
          if (observer) observer.observe(node);
          else node.classList.add("is-visible");
        }
        observeReveals(node);
      }));
    });
    mutationObserver.observe(document.getElementById("main-content") ?? document.body, { childList: true, subtree: true });

    return () => {
      observer?.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [location.pathname]);

  useEffect(() => {
    document.body.classList.toggle("menu-open", menuOpen);
    return () => document.body.classList.remove("menu-open");
  }, [menuOpen]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        const focusWasInProfileMenu = profileMenuRef.current?.contains(document.activeElement) ?? false;
        setMenuOpen(false);
        setProfileMenuOpen(false);
        if (focusWasInProfileMenu) profileMenuTriggerRef.current?.focus();
      }
    };
    const closeOnDesktop = () => {
      if (window.innerWidth > 900) setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", closeOnDesktop);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", closeOnDesktop);
    };
  }, []);

  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, []);

  const handleLogout = async () => {
    setLogoutError("");
    setProfileMenuOpen(false);
    setMenuOpen(false);

    const currentPath = location.pathname;
    const isPrivateAccountPage = currentPath === "/account" || currentPath.startsWith("/account/");

    // Leave protected account pages before clearing the user session.
    // Public pages remain exactly where the user is.
    if (isPrivateAccountPage) {
      navigate("/", { replace: true });
    }

    try {
      await logout();
    } catch {
      if (isPrivateAccountPage) {
        navigate(currentPath, { replace: true });
      }
      setLogoutError(t("common.errorLogout"));
    }
  };

  const activeLink = (activeRoot: string, path: string) => activeRoot === "/"
    ? path === "/"
    : path === activeRoot || path.startsWith(`${activeRoot}/`);

  return (
    <>
      <div className="scroll-progress" data-scroll-progress />
      <div className="site-shell">
        <header className={`site-header${menuOpen ? " is-menu-open" : ""}`} data-header>
          <Brand />
          <button
            className={`menu-toggle${menuOpen ? " is-open" : ""}`}
            type="button"
            aria-label={menuOpen ? t("common.closeMenu") : t("common.openMenu")}
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
            onClick={() => {
              setMenuOpen((value) => !value);
              setProfileMenuOpen(false);
            }}
          >
            <span />
            <span />
          </button>
          <nav
            className={`main-nav${menuOpen ? " is-open" : ""}`}
            id="main-navigation"
            aria-label={t("nav.mainAria")}
          >
            {
              publicNavigation.map((item) => (
                <Link
                  key={item.to}
                  className={activeLink(item.activeRoot, location.pathname) ? "is-active" : ""}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                >{t(item.labelKey)}
                </Link>
              ))
            }
            {
              user?.role === "admin" && (
                <Link
                  className={activeLink("/admin", location.pathname) ? "is-active" : ""}
                  to="/admin/"
                  onClick={() => setMenuOpen(false)}
                >{t("nav.admin")}</Link>
              )
            }
            <LanguageSwitcher className="language-switcher--mobile" />
          </nav>
          <div className="header-user-actions">
            <LanguageSwitcher className="language-switcher--desktop" />
            <div
              className={`profile-menu${profileMenuOpen ? " is-open" : ""}`}
              ref={profileMenuRef}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setProfileMenuOpen(false);
                }
              }}
            >
              <button
                className="profile-menu-trigger"
                ref={profileMenuTriggerRef}
                type="button"
                aria-label={itemCount > 0 ? t("nav.profileMenuCartCount", { count: itemCount }) : t("nav.profileMenuAria")}
                aria-expanded={profileMenuOpen}
                aria-controls="profile-menu-dropdown"
                disabled={isLoading}
                onClick={() => setProfileMenuOpen((value) => !value)}
              >
                <span className="profile-menu-avatar-wrap">
                  <UserAvatar
                    background={user?.avatar_background ?? (user ? "honey" : "slate")}
                    letter={user?.avatar_letter ?? (user?.first_name?.slice(0, 1) || user?.username?.slice(0, 1) || "?")}
                    size="small"
                  />
                  {itemCount > 0 && (
                    <span className="profile-cart-count" aria-hidden="true">{itemCount > 99 ? "99+" : itemCount}</span>
                  )}
                </span>
                {user && <span className="header-user-name" title={user.email}>{user.first_name || user.username}</span>}
              </button>
              {profileMenuOpen && !isLoading && (
                <div className="profile-menu-dropdown" id="profile-menu-dropdown">
                  <Link className="profile-menu-cart-link" to="/cart/" onClick={() => setProfileMenuOpen(false)}>
                    <span>{t("nav.cart")}</span>
                    <span className="profile-menu-cart-total">{itemCount}</span>
                  </Link>
                  {user ? (
                    <>
                      <Link to="/account/" onClick={() => setProfileMenuOpen(false)}>
                        {t("nav.account")}
                      </Link>
                      <button className="profile-menu-signout" type="button" onClick={() => void handleLogout()}>
                        {t("nav.logout")}
                      </button>
                    </>
                  ) : (
                    <>
                      <Link to="/login" onClick={() => setProfileMenuOpen(false)}>
                        {t("auth.login")}
                      </Link>
                      <Link to="/register" onClick={() => setProfileMenuOpen(false)}>
                        {t("auth.createAccount")}
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>
        <main id="main-content">
          {
            logoutError && (
              <p className="logout-error wrap" role="alert">{logoutError}</p>
            )
          }
          <Outlet />
        </main>
        <footer className="site-footer">
          <div className="footer-main wrap">
            <div className="footer-brand">
              <Brand footer />
              <p>{t("footer.tagline")}</p>
            </div>
            <div className="footer-contact">
              <span className="footer-label">{t("footer.question")}</span>
              <Link to="/contacts/" className="footer-link">
                {t("footer.contact")} <span><ArrowIcon direction="up-right" /></span>
              </Link>
            </div>
          </div>
          <div className="footer-bottom wrap">
            <span>{t("footer.copyright", { year: new Date().getFullYear() })}</span>
            <span>{t("footer.location")}</span>
          </div>
        </footer>
      </div>
    </>
  );
}
