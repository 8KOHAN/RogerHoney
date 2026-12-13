import { useEffect, useState } from "react";

export type Locale = "uk" | "en";
export type TranslationParams = Record<string, string | number>;
type Messages = Record<string, string>;

type LocaleListener = () => void;

const STORAGE_KEY = "roger-honey-locale";
const listeners = new Set<LocaleListener>();
const messages: Record<Locale, Messages> = { uk: {}, en: {} };

function isLocale(value: string | null): value is Locale {
  return value === "uk" || value === "en";
}

function readStoredLocale(): Locale | null {
  if (typeof window === "undefined") return null;

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isLocale(stored) ? stored : null;
  } catch {
    // Language selection still works when browser storage is unavailable.
    return null;
  }
}

function detectInitialLocale(): Locale {
  if (typeof window === "undefined") return "uk";

  const stored = readStoredLocale();
  if (stored) return stored;

  const browserLanguage = window.navigator.language.toLowerCase();
  return browserLanguage.startsWith("en") ? "en" : "uk";
}

let currentLocale: Locale = detectInitialLocale();

export function registerLocaleMessages(locale: Locale, localeMessages: Messages): void {
  Object.assign(messages[locale], localeMessages);
}

export function getLocale(): Locale {
  return currentLocale;
}

export function setLocale(locale: Locale): void {
  if (locale === currentLocale) return;

  currentLocale = locale;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // The current session can still use the selected locale without persistence.
    }
    document.documentElement.lang = locale;
  }

  listeners.forEach((listener) => listener());
}

export function translate(key: string, params: TranslationParams = {}): string {
  const template = messages[currentLocale][key] ?? key;
  return template.replace(/\{\{([\w]+)\}\}/g, (placeholder, name: string) => {
    const value = params[name];
    return value === undefined ? placeholder : String(value);
  });
}

export const t = translate;

export function useLocale(): { locale: Locale; setLocale: (locale: Locale) => void } {
  const [locale, setCurrentLocale] = useState<Locale>(currentLocale);

  useEffect(() => {
    const listener = () => setCurrentLocale(currentLocale);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return { locale, setLocale };
}

export function initializeLocale(): void {
  if (typeof document !== "undefined") {
    document.documentElement.lang = currentLocale;
  }
}
