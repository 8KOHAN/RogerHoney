import { useEffect, useState } from "react";
import { getCatalogLanguages } from "../api/catalogLanguagesApi";
import type { CatalogLanguage } from "./types";

const FALLBACK_LANGUAGES: CatalogLanguage[] = [
  {
    id: -1,
    code: "uk",
    name: "Ukrainian",
    native_name: "Українська",
    is_active: true,
    is_default: true,
    is_system: true,
    sort_order: 0,
  },
  {
    id: -2,
    code: "en",
    name: "English",
    native_name: "English",
    is_active: true,
    is_default: false,
    is_system: true,
    sort_order: 1,
  },
];

/**
 * Load active catalog languages for the administration forms.
 * The fallback keeps the forms usable before catalog languages are configured
 * or when the language endpoint is temporarily unavailable.
 */
export function useCatalogLanguages(): CatalogLanguage[] {
  const [languages, setLanguages] = useState<CatalogLanguage[]>(FALLBACK_LANGUAGES);

  useEffect(() => {
    let isMounted = true;

    getCatalogLanguages()
      .then((result) => {
        if (!isMounted) return;

        const activeLanguages = result
          .filter((language) => language.is_active)
          .sort((left, right) => left.sort_order - right.sort_order || left.code.localeCompare(right.code));

        setLanguages(activeLanguages.length > 0 ? activeLanguages : FALLBACK_LANGUAGES);
      })
      .catch(() => {
        if (isMounted) setLanguages(FALLBACK_LANGUAGES);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return languages;
}
