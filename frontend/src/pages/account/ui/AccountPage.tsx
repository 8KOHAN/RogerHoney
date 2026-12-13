import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import type { AvatarBackground } from "../../../entities/user/model/types";
import { useAuth } from "../../../features/auth/model/AuthProvider";
import { readableApiError } from "../../../shared/api/client";
import { UserAvatar } from "../../../shared/ui/data-display/UserAvatar";
import "./AccountPage.css";

const backgrounds: AvatarBackground[] = ["honey", "forest", "ocean", "plum", "rose", "slate"];
const backgroundLabelKeys: Record<AvatarBackground, "account.honey" | "account.forest" | "account.ocean" | "account.plum" | "account.rose" | "account.slate"> = {
  honey: "account.honey",
  forest: "account.forest",
  ocean: "account.ocean",
  plum: "account.plum",
  rose: "account.rose",
  slate: "account.slate",
};

export function AccountPage() {
  const { t, i18n } = useTranslation();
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
        avatar_letter: letter.trim().slice(0, 1).toLocaleUpperCase(i18n.resolvedLanguage ?? "en"),
      });
      setMessage(t("account.saveSuccess"));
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
          <span className="account-kicker">{t("account.kicker")}</span>
          <h1>{t("account.title")}<span>.</span></h1>
          <p>{t("account.description")}</p>
        </div>

        <div className="account-grid">
          <aside className="account-preview-card">
            <span className="account-section-label">{t("account.preview")}</span>
            <UserAvatar background={background} letter={letter || "?"} size="large" />
            <strong>{firstName || user?.username || t("account.defaultUser")}</strong>
            <span>{email}</span>
            <div className="account-preview-line" />
            <small>{t("account.profilePreview")}</small>
          </aside>

          <form className="account-settings-card" onSubmit={(event) => void handleSubmit(event)}>
            <div className="account-settings-heading">
              <div>
                <span className="account-section-label">{t("account.personalData")}</span>
                <h2>{t("account.profile")}</h2>
              </div>
            </div>

            <div className="account-identity-fields">
              <label className="account-field account-field--text">
                <span>{t("account.firstName")}</span>
                <input
                  type="text"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  maxLength={150}
                  placeholder={t("account.firstNamePlaceholder")}
                  autoComplete="given-name"
                />
              </label>
              <label className="account-field account-field--text">
                <span>{t("account.email")}</span>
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
                <span className="account-section-label">{t("account.personalization")}</span>
                <h2>{t("account.avatarDesign")}</h2>
              </div>
            </div>

            <label className="account-field">
              <span>{t("account.avatarCharacter")}</span>
              <input
                value={letter}
                onChange={(event) => setLetter(event.target.value.slice(0, 1).toLocaleUpperCase(i18n.resolvedLanguage ?? "en"))}
                maxLength={1}
                required
                aria-label={t("account.avatarLetterAria")}
              />
            </label>

            <fieldset className="account-background-field">
              <legend>{t("account.backgroundColor")}</legend>
              <div className="account-background-options">
                {backgrounds.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={`account-color-option account-color-option--${option}${background === option ? " is-selected" : ""}`}
                    onClick={() => setBackground(option)}
                    aria-label={t(backgroundLabelKeys[option])}
                    aria-pressed={background === option}
                    title={t(backgroundLabelKeys[option])}
                  >
                    {background === option && <span aria-hidden="true">✓</span>}
                  </button>
                ))}
              </div>
              <span className="account-selected-color">{t(backgroundLabelKeys[background])}</span>
            </fieldset>

            {error && <p className="account-feedback account-feedback--error" role="alert">{error}</p>}
            {message && <p className="account-feedback" role="status">{message}</p>}

            <button type="submit" className="account-save-button" disabled={isSaving || !letter.trim()}>
              {isSaving ? t("account.saving") : t("account.saveSettings")}
            </button>
            <Link to="/products/" className="account-back-link">{t("account.backToCatalog")}</Link>
          </form>
        </div>
      </div>
    </section>
  );
}
