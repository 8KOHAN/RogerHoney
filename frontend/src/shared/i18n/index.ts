import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import uk from "./locales/uk.json";

export const languageOptions = [
  { code: "uk", shortLabel: "UA", translationKey: "language.uk" },
  { code: "en", shortLabel: "EN", translationKey: "language.en" },
] as const;

export type SupportedLanguage = (typeof languageOptions)[number]["code"];

const resources = {
  en: { translation: en },
  uk: { translation: uk },
} satisfies Record<SupportedLanguage, { translation: Record<string, unknown> }>;

export const supportedLanguages = Object.keys(resources) as SupportedLanguage[];

export function normalizeLanguage(language: string | undefined): SupportedLanguage {
  const languageCode = language?.toLowerCase().split(/[-_]/, 1)[0];
  return supportedLanguages.includes(languageCode as SupportedLanguage)
    ? languageCode as SupportedLanguage
    : "en";
}

const i18nReady = i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "en",
    supportedLngs: [...supportedLanguages],
    nonExplicitSupportedLngs: true,
    load: "languageOnly",
    defaultNS: "translation",
    interpolation: {
      // React escapes text nodes; disable i18next escaping to avoid double-escaping.
      escapeValue: false,
    },
    returnNull: false,
    detection: {
      order: ["localStorage", "navigator"],
      lookupLocalStorage: "rogerHoneyLanguage",
      // Only an explicit choice is persisted by LanguageSwitcher. Browser-detected
      // preferences stay automatic and can follow later system-language changes.
      caches: [],
    },
    react: {
      useSuspense: false,
    },
  });

function syncDocumentLanguage(language: string | undefined) {
  const resolvedLanguage = normalizeLanguage(language);
  document.documentElement.lang = resolvedLanguage;
  document.documentElement.dataset.language = resolvedLanguage;
  document.title = i18n.t("meta.title", { lng: resolvedLanguage });
  const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (description) description.content = i18n.t("meta.description", { lng: resolvedLanguage });
}

i18n.on("languageChanged", syncDocumentLanguage);
void i18nReady.then(() => syncDocumentLanguage(i18n.resolvedLanguage ?? i18n.language));

export { i18n, i18nReady };
export default i18n;
