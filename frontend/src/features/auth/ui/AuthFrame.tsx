import "./Auth.css";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "../../../shared/i18n/ui/LanguageSwitcher";

export function AuthFrame({ title, subtitle, children, footer }: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  const { t } = useTranslation();
  const location = useLocation();
  const requestedPath = (location.state as { from?: unknown } | null)?.from;
  const continuePath =
    typeof requestedPath === "string" &&
    requestedPath.startsWith("/") &&
    !requestedPath.startsWith("//") &&
    !/^\/(?:login|register|account|admin)(?:\/|$)/.test(requestedPath)
      ? requestedPath
      : "/";

  return (
    <main className="auth-page">
      <div className="auth-orb auth-orb-one" aria-hidden="true" />
      <div className="auth-orb auth-orb-two" aria-hidden="true" />
      <div className="auth-shell">
        <div className="auth-header">
          <Link to="/" className="auth-brand" aria-label={t("nav.brandHome")}>
            <span className="auth-brand-mark">RH</span>
            <span className="brand-text">
              ROGER <span>HONEY</span>
              <small>{t("common.brandTagline")}</small>
            </span>
          </Link>
          <LanguageSwitcher />
        </div>
        <div className="auth-panel">
          <div className="auth-kicker">
            <span className="status-dot" /> ROGER HONEY / {t("auth.members")}
          </div>
          <h1>{title}</h1>
          <p className="auth-subtitle">{subtitle}</p>
          {children}
          <Link to={continuePath} className="auth-guest-link">
            <ArrowIcon direction="left" size={15} />
            <span>{t("auth.continueAsGuest")}</span>
          </Link>
          <div className="auth-footer">{footer}</div>
        </div>
        <p className="auth-legal">{t("auth.legal")}</p>
      </div>
    </main>
  );
}
