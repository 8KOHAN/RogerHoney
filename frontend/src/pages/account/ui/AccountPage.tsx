import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import type { AvatarBackground } from "../../../entities/user/model/types";
import { useAuth } from "../../../features/auth/model/AuthProvider";
import { readableApiError } from "../../../shared/api/client";
import { UserAvatar } from "../../../shared/ui/data-display/UserAvatar";
import "./AccountPage.css";

const backgrounds: { value: AvatarBackground; label: string }[] = [
  { value: "honey", label: "Медовий" },
  { value: "forest", label: "Лісовий" },
  { value: "ocean", label: "Морський" },
  { value: "plum", label: "Сливовий" },
  { value: "rose", label: "Рожевий" },
  { value: "slate", label: "Графітовий" },
];

export function AccountPage() {
  const { user, updateProfile } = useAuth();
  const [email, setEmail] = useState(user?.email ?? "");
  const [firstName, setFirstName] = useState(user?.first_name ?? "");
  const [letter, setLetter] = useState(user?.avatar_letter ?? "R");
  const [background, setBackground] = useState<AvatarBackground>(user?.avatar_background ?? "honey");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setEmail(user?.email ?? "");
    setFirstName(user?.first_name ?? "");
    setLetter(user?.avatar_letter ?? "R");
    setBackground(user?.avatar_background ?? "honey");
  }, [user?.email, user?.first_name, user?.avatar_background, user?.avatar_letter]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSaving(true);
    try {
      await updateProfile({
        email: email.trim(),
        first_name: firstName.trim(),
        avatar_background: background,
        avatar_letter: letter.trim().slice(0, 1).toLocaleUpperCase("uk-UA"),
      });
      setMessage("Налаштування профілю збережено.");
    } catch (requestError) {
      setError(readableApiError(requestError));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="account-page">
      <div className="wrap account-wrap">
        <div className="account-intro">
          <span className="account-kicker">ОСОБИСТИЙ ПРОСТІР</span>
          <h1>Ваш кабінет<span>.</span></h1>
          <p>Оновлюйте особисті дані й налаштовуйте вигляд профілю. Ваш аватар відображатиметься у верхній навігації та біля ваших коментарів.</p>
        </div>

        <div className="account-grid">
          <aside className="account-preview-card">
            <span className="account-section-label">ПОПЕРЕДНІЙ ПЕРЕГЛЯД</span>
            <UserAvatar background={background} letter={letter || "?"} size="large" />
            <strong>{firstName || user?.username || "Користувач"}</strong>
            <span>{email}</span>
            <div className="account-preview-line" />
            <small>Так виглядатиме ваш профіль на сайті</small>
          </aside>

          <form className="account-settings-card" onSubmit={(event) => void handleSubmit(event)}>
            <div className="account-settings-heading">
              <div>
                <span className="account-section-label">ОСОБИСТІ ДАНІ</span>
                <h2>Ваш профіль</h2>
              </div>
            </div>

            <div className="account-identity-fields">
              <label className="account-field account-field--text">
                <span>Ім'я</span>
                <input
                  type="text"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  maxLength={150}
                  placeholder="Як до вас звертатися"
                  autoComplete="given-name"
                />
              </label>
              <label className="account-field account-field--text">
                <span>Електронна пошта</span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  maxLength={254}
                  required
                  autoComplete="email"
                />
              </label>
            </div>

            <div className="account-settings-heading account-settings-heading--secondary">
              <div>
                <span className="account-section-label">ПЕРСОНАЛІЗАЦІЯ</span>
                <h2>Оформлення аватара</h2>
              </div>
            </div>

            <label className="account-field">
              <span>Літера або цифра</span>
              <input
                value={letter}
                onChange={(event) => setLetter(event.target.value.slice(0, 1).toLocaleUpperCase("uk-UA"))}
                maxLength={1}
                required
                aria-label="Літера аватара"
              />
            </label>

            <fieldset className="account-background-field">
              <legend>Колір тла</legend>
              <div className="account-background-options">
                {backgrounds.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`account-color-option account-color-option--${option.value}${background === option.value ? " is-selected" : ""}`}
                    onClick={() => setBackground(option.value)}
                    aria-label={option.label}
                    aria-pressed={background === option.value}
                    title={option.label}
                  >
                    {background === option.value && <span aria-hidden="true">✓</span>}
                  </button>
                ))}
              </div>
              <span className="account-selected-color">{backgrounds.find((option) => option.value === background)?.label}</span>
            </fieldset>

            {error && <p className="account-feedback account-feedback--error" role="alert">{error}</p>}
            {message && <p className="account-feedback" role="status">{message}</p>}

            <button type="submit" className="account-save-button" disabled={isSaving || !letter.trim()}>
              {isSaving ? "Зберігаємо…" : "Зберегти налаштування"}
            </button>
            <Link to="/products/" className="account-back-link">Повернутися до каталогу</Link>
          </form>
        </div>
      </div>
    </section>
  );
}
