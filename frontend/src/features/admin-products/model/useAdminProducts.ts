import { useCallback, useEffect, useState } from "react";
import type { Product, ProductInput } from "../../../entities/product/model/types";
import { createProduct, deleteProduct, getProducts, updateProduct } from "../../../entities/product/api/productsApi";
import { readableApiError } from "../../../shared/api/client";
import { useLocale } from "../../../shared/lib/i18n";

export function useAdminProducts() {
  const { locale } = useLocale();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      setProducts(await getProducts());
    } catch (requestError) {
      setError(readableApiError(requestError));
    } finally {
      setIsLoading(false);
    }
  }, [locale]);

  useEffect(() => { void reload(); }, [reload]);

  const save = useCallback(async (input: ProductInput, productId?: number) => {
    setIsSaving(true);
    setError("");
    try {
      const savedProduct = productId === undefined
        ? await createProduct(input)
        : await updateProduct(productId, input);
      setProducts((current) => productId === undefined
        ? [savedProduct, ...current]
        : current.map((product) => product.id === productId ? savedProduct : product));
      return savedProduct;
    } catch (requestError) {
      const message = readableApiError(requestError);
      setError(message);
      throw new Error(message);
    } finally {
      setIsSaving(false);
    }
  }, []);

  const remove = useCallback(async (productId: number) => {
    setError("");
    try {
      await deleteProduct(productId);
      setProducts((current) => current.filter((product) => product.id !== productId));
    } catch (requestError) {
      const message = readableApiError(requestError);
      setError(message);
      throw new Error(message);
    }
  }, []);

  return { products, isLoading, isSaving, error, setError, reload, save, remove };
}
