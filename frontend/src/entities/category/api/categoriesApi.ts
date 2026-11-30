import type { Category, CategoryInput } from "../model/types";
import { api } from "../../../shared/api/client";

export const getCategories = () => api.get<Category[]>("/categories/");
export const createCategory = (input: CategoryInput) => api.post<Category>("/categories/", input);
export const updateCategory = (id: number, input: CategoryInput) => api.patch<Category>(`/categories/${id}/`, input);
export const deleteCategory = (id: number) => api.delete<void>(`/categories/${id}/`);
