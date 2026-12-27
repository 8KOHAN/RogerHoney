import type { CommentPermissionUser } from "../../../entities/user/model/types";
import type { ProductComment } from "../../../entities/product/model/types";
import { api } from "../../../shared/api/client";

export interface ProductCommentPage {
  count: number;
  total_count: number;
  next: string | null;
  previous: string | null;
  results: ProductComment[];
}

export const getProductComments = (productId: number, page = 1, pageSize = 20) =>
  api.get<ProductCommentPage>(`/products/${productId}/comments/?page=${page}&page_size=${pageSize}`);

export const getProductCommentReplies = (productId: number, parentId: number, page = 1, pageSize = 10) =>
  api.get<ProductCommentPage>(`/products/${productId}/comments/?parent_id=${parentId}&page=${page}&page_size=${pageSize}`);

export const getProductCommentById = (commentId: number) =>
  api.get<ProductComment>(`/comments/${commentId}/`);

export const createProductComment = (
  productId: number,
  text: string,
  parentId?: number,
  replyToId?: number,
) => api.post<ProductComment>(`/products/${productId}/comments/`, {
  text,
  ...(parentId === undefined ? {} : { parent_id: parentId }),
  ...(replyToId === undefined ? {} : { reply_to_id: replyToId }),
});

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
