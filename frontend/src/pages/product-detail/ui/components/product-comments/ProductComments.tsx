import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { ProductComment } from "../../../../../entities/product/model/types";
import { normalizeLanguage } from "../../../../../shared/i18n";
import { readableApiError } from "../../../../../shared/api/client";
import { useAuth } from "../../../../../features/auth/model/AuthProvider";
import {
  createProductComment,
  deleteProductComment,
  getProductComments,
  updateProductComment,
} from "../../../../../features/comments/api/commentsApi";
import { ProductCommentForm } from "../product-comment-form/ProductCommentForm";
import { ProductCommentItem } from "../product-comment-item/ProductCommentItem";
import "./ProductComments.css";

type ProductCommentsProps = {
  productId: number;
};

export function ProductComments({ productId }: ProductCommentsProps) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [comments, setComments] = useState<ProductComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [commentError, setCommentError] = useState("");
  const [isSendingComment, setIsSendingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [busyCommentId, setBusyCommentId] = useState<number | null>(null);
  const locale = normalizeLanguage(i18n.resolvedLanguage ?? i18n.language);
  const dateLocale = locale === "uk" ? "uk-UA" : "en-US";

  useEffect(() => {
    let active = true;
    setComments([]);
    setCommentError("");
    setEditingCommentId(null);
    setEditingCommentText("");
    setCommentsLoading(true);

    getProductComments(productId)
      .then((loaded) => {
        if (active) setComments(loaded);
      })
      .catch((requestError: unknown) => {
        if (active) setCommentError(readableApiError(requestError));
      })
      .finally(() => {
        if (active) setCommentsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [productId]);

  const submitComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!commentText.trim()) return;
    setCommentError("");
    setIsSendingComment(true);

    try {
      const created = await createProductComment(productId, commentText.trim());
      setComments((current) => [created, ...current]);
      setCommentText("");
    } catch (requestError) {
      setCommentError(readableApiError(requestError));
    } finally {
      setIsSendingComment(false);
    }
  };

  const canManageComment = (comment: ProductComment) =>
    Boolean(user && (user.role === "admin" || user.id === comment.author_id));

  const beginEditComment = (comment: ProductComment) => {
    setEditingCommentId(comment.id);
    setEditingCommentText(comment.text);
    setCommentError("");
  };

  const cancelEditComment = () => {
    setEditingCommentId(null);
    setEditingCommentText("");
  };

  const saveEditedComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (editingCommentId === null || editingCommentText.trim().length < 2) return;
    setBusyCommentId(editingCommentId);
    setCommentError("");

    try {
      const updated = await updateProductComment(editingCommentId, editingCommentText.trim());
      setComments((current) => current.map((comment) => comment.id === updated.id ? updated : comment));
      cancelEditComment();
    } catch (requestError) {
      setCommentError(readableApiError(requestError));
    } finally {
      setBusyCommentId(null);
    }
  };

  const removeComment = async (comment: ProductComment) => {
    if (!window.confirm(t("productDetail.deleteCommentConfirm"))) return;
    setBusyCommentId(comment.id);
    setCommentError("");

    try {
      await deleteProductComment(comment.id);
      setComments((current) => current.filter((item) => item.id !== comment.id));
      if (editingCommentId === comment.id) cancelEditComment();
    } catch (requestError) {
      setCommentError(readableApiError(requestError));
    } finally {
      setBusyCommentId(null);
    }
  };

  return (
    <section className="product-comments-section" aria-labelledby="product-comments-title">
      <div className="product-comments-heading">
        <div>
          <span>{t("productDetail.customerThoughts")}</span>
          <h2 id="product-comments-title">{t("productDetail.comments")} <small>{comments.length}</small></h2>
        </div>
        <p>{t("productDetail.commentPrompt")}</p>
      </div>

      <ProductCommentForm
        avatarBackground={user?.avatar_background}
        avatarLetter={user?.avatar_letter}
        canComment={Boolean(user?.can_comment)}
        commentText={commentText}
        isSending={isSendingComment}
        onCommentTextChange={setCommentText}
        onSubmit={(event) => void submitComment(event)}
      />
      {!user?.can_comment && (
        <p className="product-comments-locked" role="status">{t("productDetail.locked")}</p>
      )}
      {commentError && <p className="product-comments-error" role="alert">{commentError}</p>}

      <div className="product-comments-list">
        {commentsLoading && <p className="product-comments-empty">{t("common.loadingComments")}</p>}
        {!commentsLoading && comments.length === 0 && (
          <p className="product-comments-empty">{t("productDetail.noComments")}</p>
        )}
        {comments.map((comment) => (
          <ProductCommentItem
            key={comment.id}
            comment={comment}
            dateLocale={dateLocale}
            canManage={canManageComment(comment)}
            isEditing={editingCommentId === comment.id}
            editingText={editingCommentText}
            isBusy={busyCommentId === comment.id}
            onStartEdit={beginEditComment}
            onCancelEdit={cancelEditComment}
            onEditingTextChange={setEditingCommentText}
            onSaveEdit={(event) => void saveEditedComment(event)}
            onDelete={(item) => void removeComment(item)}
          />
        ))}
      </div>
    </section>
  );
}
