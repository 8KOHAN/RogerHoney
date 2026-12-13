import { normalizeLanguage } from "../../../shared/i18n";

export function formatPrice(value: string | number, language?: string): string {
  const numericValue = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numericValue)) return `${value} ₴`;

  const resolvedLanguage = normalizeLanguage(language);
  const locale = resolvedLanguage === "uk" ? "uk-UA" : "en-US";

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "UAH",
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 2,
    minimumFractionDigits: numericValue % 1 === 0 ? 0 : 2,
  }).format(numericValue);
}
