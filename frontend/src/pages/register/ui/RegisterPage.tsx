import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { useTranslation } from "react-i18next";
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../features/auth/model/AuthProvider";
import { readableApiError } from "../../../shared/api/client";
import { AuthFrame } from "../../../features/auth/ui/AuthFrame";

export function RegisterPage() {
  const { t } = useTranslation();
  const { isLoading, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [lovesBees, setLovesBees] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!lovesBees) {
      setError(t("auth.loveBeesRequired"));
      return;
    }
    if (password !== passwordConfirm) {
      setError(t("auth.passwordsMismatch"));
      return;
    }
    setIsSubmitting(true);
    try {
      await register({
        username: username.trim(),
        first_name: firstName.trim(),
        email: email.trim(),
        password,
        password_confirm: passwordConfirm,
        loves_bees: lovesBees,
      });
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
      title={t("auth.registerTitle")}
      subtitle={t("auth.registerSubtitle")}
      footer={<>{t("auth.registerPrompt")} <Link to="/login" state={location.state}>{t("auth.login")} <span><ArrowIcon direction="up-right" /></span></Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        {
          error && (
            <div className="auth-error" role="alert">{error}</div>
          )
        }
        <div className="auth-field-row">
          <label className="auth-field">
            <span>{t("auth.username")}</span>
            <input
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              minLength={3}
              maxLength={150}
              required
            />
          </label>
          <label className="auth-field">
            <span>{t("auth.firstName")} <small>({t("common.optional")})</small></span>
            <input
              autoComplete="given-name"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              maxLength={150}
            />
          </label>
        </div>
        <label className="auth-field">
          <span>{t("auth.email")}</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        <div className="auth-field-row">
          <label className="auth-field">
            <span>{t("auth.password")}</span>
            <input
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </label>
          <label className="auth-field">
            <span>{t("auth.confirmPassword")}</span>
            <input
              type="password"
              autoComplete="new-password"
              value={passwordConfirm}
              onChange={(event) => setPasswordConfirm(event.target.value)}
              minLength={8}
              required
            />
          </label>
        </div>
        <label className={`bee-confirmation${lovesBees ? " is-checked" : ""}`}>
          <input
            type="checkbox"
            checked={lovesBees}
            onChange={(event) => setLovesBees(event.target.checked)}
            required
          />
          <span className="bee-checkbox-mark" aria-hidden="true">✓</span>
          <span>
            <strong>{t("auth.loveBees")}</strong>
            <small>{t("auth.loveBeesHelp")}</small>
          </span>
        </label>
        <button
          className="button button-honey auth-submit"
          type="submit"
          disabled={isSubmitting || isLoading || !lovesBees}
        >
          {isSubmitting ? t("auth.registerLoading") : t("auth.registerSubmit")}
          <span><ArrowIcon direction="up-right" /></span>
        </button>
      </form>
    </AuthFrame>
  );
}
