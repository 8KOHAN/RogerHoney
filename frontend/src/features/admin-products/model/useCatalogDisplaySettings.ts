import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getCatalogSettings, updateCatalogSettings } from "../../../entities/catalog/api/catalogSettingsApi";
import { readableApiError } from "../../../shared/api/client";

export function useCatalogDisplaySettings() {
  const { t } = useTranslation();
  const [productsPerPage, setProductsPerPage] = useState(12);
  const [savedProductsPerPage, setSavedProductsPerPage] = useState(12);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    getCatalogSettings()
      .then((settings) => {
        if (!active) return;
        const value = Math.max(1, Math.min(60, Number(settings.products_per_page) || 12));
        setProductsPerPage(value);
        setSavedProductsPerPage(value);
      })
      .catch((requestError: unknown) => {
        if (active) setError(readableApiError(requestError));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, []);

  const changeProductsPerPage = (value: number) => {
    setProductsPerPage(value);
    setMessage("");
  };

  const save = async () => {
    setIsSaving(true);
    setError("");
    setMessage("");
    try {
      const settings = await updateCatalogSettings(productsPerPage);
      const value = settings.products_per_page;
      setProductsPerPage(value);
      setSavedProductsPerPage(value);
      setMessage(t("adminProducts.settingsSaved"));
    } catch (requestError) {
      setError(readableApiError(requestError));
    } finally {
      setIsSaving(false);
    }
  };

  return {
    productsPerPage,
    savedProductsPerPage,
    isLoading,
    isSaving,
    error,
    message,
    changeProductsPerPage,
    save,
  };
}
