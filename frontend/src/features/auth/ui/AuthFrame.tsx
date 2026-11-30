import "./Auth.css";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function AuthFrame({ title, subtitle, children, footer }: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <main className="auth-page">
      <div className="auth-orb auth-orb-one" aria-hidden="true" />
      <div className="auth-orb auth-orb-two" aria-hidden="true" />
      <div className="auth-shell">
        <Link to="/login" className="auth-brand" aria-label="ROGER HONEY">
          <span className="auth-brand-mark">RH</span>
          <span className="brand-text">ROGER <span>HONEY</span><small>FROM THE WORLD OF BEES</small></span>
        </Link>
        <div className="auth-panel">
          <div className="auth-kicker"><span className="status-dot" /> ROGER HONEY / MEMBERS</div>
          <h1>{title}</h1>
          <p className="auth-subtitle">{subtitle}</p>
          {children}
          <div className="auth-footer">{footer}</div>
        </div>
        <p className="auth-legal">Маленька пасіка. Велика любов до своєї справи.</p>
      </div>
    </main>
  );
}
