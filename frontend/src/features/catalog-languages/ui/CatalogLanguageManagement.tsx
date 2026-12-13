import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createCatalogLanguage, getCatalogLanguages } from "../../../entities/catalog/api/catalogLanguagesApi";
import type { CatalogLanguage } from "../../../entities/catalog/model/types";
import { readableApiError } from "../../../shared/api/client";
import { t } from "../../../shared/lib/i18n";
import "./CatalogLanguageManagement.css";

export function CatalogLanguageManagement() {
  const [languages, setLanguages] = useState<CatalogLanguage[]>([]);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [nativeName, setNativeName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const reload = useCallback(async () => {
    setIsLoading(true);
    try {
      setLanguages(await getCatalogLanguages(true));
      setError("");
    } catch (requestError) {
      setError(readableApiError(requestError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setIsSaving(true);
    try {
      const created = await createCatalogLanguage({
        code: code.trim().toLowerCase().replace(/_/g, "-"),
        name: name.trim(),
        native_name: nativeName.trim(),
      });
      setLanguages((current) => [...current, created].sort((left, right) =>
        left.sort_order - right.sort_order || left.name.localeCompare(right.name),
      ));
      setCode("");
      setName("");
      setNativeName("");
      setNotice(t("Мову додано. Вона з'явиться у вкладках перекладу товарів і категорій."));
    } catch (requestError) {
      setError(readableApiError(requestError));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="admin-section-panel catalog-language-management">
      <div className="admin-page-heading">
        <div>
          <span className="admin-kicker">{t("НАЛАШТУВАННЯ КАТАЛОГУ")}</span>
          <h1>{t("Мови каталогу")}<span>.</span></h1>
          <p>{t("Керуйте мовами, якими можна перекладати назви та описи наявних і майбутніх товарів і категорій.")}</p>
        </div>
      </div>

      {error && <div className="admin-alert" role="alert">{error}</div>}
      {notice && <div className="admin-notice" role="status">{notice}</div>}

      <div className="admin-language-layout">
        <section className="admin-data-panel">
          <div className="admin-data-toolbar">
            <div>
              <strong>{t("Доступні мови")}</strong>
              <span>{languages.length}</span>
            </div>
            <button type="button" className="admin-button admin-button--quiet" onClick={() => void reload()} disabled={isLoading}>
              {t("Оновити список")}
            </button>
          </div>
          {isLoading ? (
            <div className="admin-empty-state">{t("Завантажуємо мови...")}</div>
          ) : (
            <div className="admin-language-list">
              {languages.map((language) => (
                <article className="admin-language-item" key={language.id}>
                  <div className="admin-language-code">{language.code.toUpperCase()}</div>
                  <div className="admin-language-copy">
                    <strong>{language.native_name}</strong>
                    <span>{language.name}</span>
                  </div>
                  <div className="admin-language-badges">
                    {language.is_default && <span>{t("Основна")}</span>}
                    {language.is_system && <span>{t("Системна")}</span>}
                    {!language.is_active && <span>{t("Неактивна")}</span>}
                  </div>
                </article>
              ))}
              {!languages.length && <div className="admin-empty-state">{t("Мови каталогу не знайдені.")}</div>}
            </div>
          )}
        </section>

        <form className="admin-form admin-language-create" onSubmit={(event) => void submit(event)}>
          <div>
            <span className="admin-kicker">{t("РОЗШИРЕННЯ КАТАЛОГУ")}</span>
            <h2>{t("Додати мову")}</h2>
            <p>{t("Це додасть мову лише для вмісту каталогу. Мова інтерфейсу поки перемикається між українською та англійською.")}</p>
          </div>
          <label className="admin-field">
            <span>{t("Код мови *")}</span>
            <input value={code} onChange={(event) => setCode(event.target.value)} placeholder="pl" maxLength={12} pattern="[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?" required />
          </label>
          <label className="admin-field">
            <span>{t("Назва англійською *")}</span>
            <input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} placeholder="Polish" required />
          </label>
          <label className="admin-field">
            <span>{t("Назва рідною мовою *")}</span>
            <input value={nativeName} onChange={(event) => setNativeName(event.target.value)} maxLength={80} placeholder="Polski" required />
          </label>
          <button type="submit" className="admin-button admin-button--primary" disabled={isSaving}>
            {isSaving ? t("Збереження…") : t("＋ Додати мову")}
          </button>
        </form>
      </div>
    </section>
  );
}
