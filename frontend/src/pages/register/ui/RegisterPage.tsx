import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../../features/auth/model/AuthProvider";
import { readableApiError } from "../../../shared/api/client";
import { AuthFrame } from "../../../features/auth/ui/AuthFrame";

export function RegisterPage() {
  const { user, isLoading, register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [lovesBees, setLovesBees] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isLoading && user) return <Navigate to="/" replace />;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!lovesBees) {
      setError("Підтвердіть, що ви любите бджіл, щоб створити обліковий запис.");
      return;
    }
    if (password !== passwordConfirm) {
      setError("Паролі не збігаються.");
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
      navigate("/", { replace: true });
    } catch (submitError) {
      setError(readableApiError(submitError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthFrame
      title="Створімо знайомство."
      subtitle="Обліковий запис відкриє доступ до сайту та його можливостей."
      footer={<>Вже маєте акаунт? <Link to="/login">Увійти <span><ArrowIcon direction="up-right" /></span></Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        {
          error && (
            <div className="auth-error" role="alert">{error}</div>
          )
        }
        <div className="auth-field-row">
          <label className="auth-field">
            <span>Ім'я користувача</span>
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
            <span>Ваше ім'я <small>(необов'язково)</small></span>
            <input
              autoComplete="given-name"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              maxLength={150}
            />
          </label>
        </div>
        <label className="auth-field">
          <span>Електронна пошта</span>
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
            <span>Пароль</span>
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
            <span>Повторіть пароль</span>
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
            <strong>Чи любите ви бджіл?</strong>
            <small>Підтвердження обов'язкове для створення акаунта.</small>
          </span>
        </label>
        <button
          className="button button-honey auth-submit"
          type="submit"
          disabled={isSubmitting || isLoading || !lovesBees}
        >
          {isSubmitting ? "Створення акаунта..." : "Створити акаунт"}
          <span><ArrowIcon direction="up-right" /></span>
        </button>
      </form>
    </AuthFrame>
  );
}
