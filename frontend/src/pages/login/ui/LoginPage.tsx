import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { useTranslation } from "react-i18next";
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../features/auth/model/AuthProvider";
import { readableApiError } from "../../../shared/api/client";
import { AuthFrame } from "../../../features/auth/ui/AuthFrame";

export function LoginPage() {
  const { t } = useTranslation();
  const { isLoading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await login({ identifier: identifier.trim(), password });
      const redirectPath = (location.state as { from?: string } | null)?.from;
      navigate(redirectPath?.startsWith("/") && !redirectPath.startsWith("//") ? redirectPath : "/", { replace: true });
    } catch (submitError) {
      setError(readableApiError(submitError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthFrame
      title={t("auth.loginTitle")}
      subtitle={t("auth.loginSubtitle")}
      footer={<>{t("auth.loginPrompt")} <Link to="/register" state={location.state}>{t("auth.createAccount")} <span><ArrowIcon direction="up-right" /></span></Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        {
          error && (
            <div className="auth-error" role="alert">{error}</div>
          )
        }
        <label className="auth-field">
          <span>{t("auth.identifier")}</span>
          <input
            autoComplete="username"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            required
          />
        </label>
        <label className="auth-field">
          <span>{t("auth.password")}</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        <button className="button button-honey auth-submit" type="submit" disabled={isSubmitting || isLoading}>
          {isSubmitting ? t("auth.loginLoading") : t("auth.loginSubmit")}
          <span><ArrowIcon direction="up-right" /></span>
        </button>
      </form>
    </AuthFrame>
  );
}
