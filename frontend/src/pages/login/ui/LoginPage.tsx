import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../../features/auth/model/AuthProvider";
import { readableApiError } from "../../../shared/api/client";
import { AuthFrame } from "../../../features/auth/ui/AuthFrame";

export function LoginPage() {
  const { user, isLoading, login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isLoading && user) return <Navigate to="/" replace />;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await login({ identifier: identifier.trim(), password });
      navigate("/", { replace: true });
    } catch (submitError) {
      setError(readableApiError(submitError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthFrame
      title="Раді вас бачити."
      subtitle="Увійдіть, щоб відкрити світ ROGER HONEY."
      footer={<>Ще не маєте облікового запису? <Link to="/register">Створити акаунт <span><ArrowIcon direction="up-right" /></span></Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        {
          error && (
            <div className="auth-error" role="alert">{error}</div>
          )
        }
        <label className="auth-field">
          <span>Ім'я користувача або електронна пошта</span>
          <input
            autoComplete="username"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            required
          />
        </label>
        <label className="auth-field">
          <span>Пароль</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        <button className="button button-honey auth-submit" type="submit" disabled={isSubmitting || isLoading}>
          {isSubmitting ? "Вхід..." : "Увійти в систему"}
          <span><ArrowIcon direction="up-right" /></span>
        </button>
      </form>
    </AuthFrame>
  );
}
