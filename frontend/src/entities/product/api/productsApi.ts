import type { Product, ProductInput } from "../model/types";
import { api } from "../../../shared/api/client";

function toFormData(input: ProductInput): FormData {
  const formData = new FormData();
  formData.append("price", input.price);
  formData.append("categories", JSON.stringify(input.categories));
  formData.append("variants", JSON.stringify(input.variants));
  formData.append("gallery_order", JSON.stringify(input.galleryOrder));
  if (input.name !== undefined && input.description !== undefined) {
    formData.append("name", input.name);
    formData.append("description", input.description);
  } else {
    formData.append("translations", JSON.stringify(input.translations));
  }

  input.galleryFiles.forEach((file) => formData.append("gallery_files", file));

  if (input.image) formData.append("image", input.image);
  if (input.clear_image) formData.append("clear_image", "true");
  return formData;
}

export const getProducts = () => api.get<Product[]>("/products/");
export const getProduct = (id: number) => api.get<Product>(`/products/${id}/`);
export const createProduct = (input: ProductInput) => api.postForm<Product>("/products/", toFormData(input));
export const updateProduct = (id: number, input: ProductInput) => api.patchForm<Product>(`/products/${id}/`, toFormData(input));
export const deleteProduct = (id: number) => api.delete<void>(`/products/${id}/`);
