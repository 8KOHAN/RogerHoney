import type { CommentPermissionUser } from "../../../entities/user/model/types";
import type { ProductComment } from "../../../entities/product/model/types";
import { api } from "../../../shared/api/client";

export const getProductComments = (productId: number) =>
  api.get<ProductComment[]>(`/products/${productId}/comments/`);

export const createProductComment = (productId: number, text: string) =>
  api.post<ProductComment>(`/products/${productId}/comments/`, { text });

export const updateProductComment = (commentId: number, text: string) =>
  api.patch<ProductComment>(`/comments/${commentId}/`, { text });

export const getAdminComments = (categoryId?: number | null) => {
  const query = categoryId == null ? "" : `?category=${encodeURIComponent(String(categoryId))}`;
  return api.get<ProductComment[]>(`/comments/${query}`);
};
export const deleteProductComment = (commentId: number) => api.delete<void>(`/comments/${commentId}/`);
export const getCommentPermissionUsers = () => api.get<CommentPermissionUser[]>("/comment-users/");
export const updateCommentPermission = (userId: number, canComment: boolean) =>
  api.patch<CommentPermissionUser>(`/comment-users/${userId}/comment-permission/`, { can_comment: canComment });
