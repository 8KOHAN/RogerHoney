import { useCallback, useEffect, useState } from "react";
import type { Category, CategoryInput } from "../../../entities/category/model/types";
import { createCategory, deleteCategory, getCategories, updateCategory } from "../../../entities/category/api/categoriesApi";
import { readableApiError } from "../../../shared/api/client";
import { useLocale } from "../../../shared/lib/i18n";

export function useAdminCategories() {
  const { locale } = useLocale();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try { setCategories(await getCategories()); }
    catch (requestError) { setError(readableApiError(requestError)); }
    finally { setIsLoading(false); }
  }, [locale]);
  useEffect(() => { void reload(); }, [reload]);

  const save = useCallback(async (input: CategoryInput, categoryId?: number) => {
    setIsSaving(true);
    setError("");
    try {
      const saved = categoryId === undefined ? await createCategory(input) : await updateCategory(categoryId, input);
      setCategories((current) => categoryId === undefined ? [...current, saved] : current.map((item) => item.id === categoryId ? saved : item));
      return saved;
    } catch (requestError) {
      const message = readableApiError(requestError);
      setError(message);
      throw new Error(message);
    } finally { setIsSaving(false); }
  }, []);

  const remove = useCallback(async (categoryId: number) => {
    setError("");
    try {
      await deleteCategory(categoryId);
      setCategories((current) => current.filter((item) => item.id !== categoryId));
    } catch (requestError) {
      const message = readableApiError(requestError);
      setError(message);
      throw new Error(message);
    }
  }, []);

  return { categories, isLoading, isSaving, error, setError, reload, save, remove };
}
