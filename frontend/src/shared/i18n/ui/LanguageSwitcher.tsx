import { useTranslation } from "react-i18next";
import { i18n, languageOptions, normalizeLanguage } from "../index";
import "./LanguageSwitcher.css";

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const currentLanguage = normalizeLanguage(i18n.resolvedLanguage ?? i18n.language);

  return (
    <div className={`language-switcher ${className}`.trim()} role="group" aria-label={t("language.label")}>
      {languageOptions.map((language) => {
        const isActive = currentLanguage === language.code;
        const languageName = t(language.translationKey);

        return (
          <button
            key={language.code}
            type="button"
            className={`language-switcher__option${isActive ? " is-active" : ""}`}
            aria-label={`${t("language.switcherTitle")}: ${languageName}`}
            aria-pressed={isActive}
            lang={language.code}
            onClick={() => {
              if (isActive) return;
              try {
                window.localStorage.setItem("rogerHoneyLanguage", language.code);
              } catch {
                // Language switching still works when browser storage is unavailable.
              }
              void i18n.changeLanguage(language.code);
            }}
          >
            {language.shortLabel}
          </button>
        );
      })}
    </div>
  );
}
