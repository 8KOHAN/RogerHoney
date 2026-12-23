import { useTranslation } from "react-i18next";
import { DropdownSelect } from "../../../../../shared/ui/dropdown-select/DropdownSelect";
import "./CatalogDisplaySettings.css";

const PAGE_SIZE_OPTIONS = [6, 9, 12, 18, 24, 36, 48, 60];

type CatalogDisplaySettingsProps = {
  productsPerPage: number;
  savedProductsPerPage: number;
  isLoading: boolean;
  isSaving: boolean;
  error: string;
  message: string;
  onProductsPerPageChange: (value: number) => void;
  onSave: () => void;
};

export function CatalogDisplaySettings({
  productsPerPage,
  savedProductsPerPage,
  isLoading,
  isSaving,
  error,
  message,
  onProductsPerPageChange,
  onSave,
}: CatalogDisplaySettingsProps) {
  const { t } = useTranslation();
  const pageSizeOptions = Array.from(new Set([...PAGE_SIZE_OPTIONS, savedProductsPerPage])).sort((a, b) => a - b);

  return (
    <div className="admin-catalog-settings">
      <div className="admin-catalog-settings-copy">
        <strong>{t("adminProducts.catalogDisplay")}</strong>
        <span>{t("adminProducts.catalogDisplayDescription")}</span>
        {error && <small className="admin-catalog-settings-error" role="alert">{error}</small>}
        {message && <small className="admin-catalog-settings-success" role="status">{message}</small>}
      </div>
      <div className="admin-catalog-settings-controls">
        <div className="admin-catalog-settings-select">
          <span id="catalog-page-size-label">{t("adminProducts.pageSize")}</span>
          <DropdownSelect
            className="admin-catalog-settings-dropdown"
            ariaLabelledBy="catalog-page-size-label"
            options={pageSizeOptions.map((value) => ({ value, label: t("adminProducts.count", { count: value }) }))}
            value={productsPerPage}
            onChange={(value) => onProductsPerPageChange(Number(value))}
            disabled={isLoading || isSaving}
          />
        </div>
        <button
          type="button"
          className="admin-button admin-button--primary"
          onClick={onSave}
          disabled={isLoading || isSaving || productsPerPage === savedProductsPerPage}
        >
          {isSaving ? t("adminProducts.saving") : t("adminProducts.save")}
        </button>
      </div>
    </div>
  );
}
