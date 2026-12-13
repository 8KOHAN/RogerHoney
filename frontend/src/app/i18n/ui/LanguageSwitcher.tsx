import { t, useLocale } from "../../../shared/lib/i18n";
import "./LanguageSwitcher.css";

export function LanguageSwitcher() {
  const { locale, setLocale } = useLocale();

  return (
    <div className="locale-switcher" role="group" aria-label={t("Мова сайту")}>
      <button
        type="button"
        className={locale === "uk" ? "is-active" : ""}
        aria-pressed={locale === "uk"}
        onClick={() => setLocale("uk")}
      >
        UA
      </button>
      <button
        type="button"
        className={locale === "en" ? "is-active" : ""}
        aria-pressed={locale === "en"}
        onClick={() => setLocale("en")}
      >
        EN
      </button>
    </div>
  );
}
