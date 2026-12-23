import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { ProductComment } from "../../../../../entities/product/model/types";
import { UserAvatar } from "../../../../../shared/ui/data-display/UserAvatar";
import "./ProductCommentItem.css";

type ProductCommentItemProps = {
  comment: ProductComment;
  dateLocale: string;
  canManage: boolean;
  isEditing: boolean;
  editingText: string;
  isBusy: boolean;
  onStartEdit: (comment: ProductComment) => void;
  onCancelEdit: () => void;
  onEditingTextChange: (value: string) => void;
  onSaveEdit: (event: FormEvent<HTMLFormElement>) => void;
  onDelete: (comment: ProductComment) => void;
};

export function ProductCommentItem({
  comment,
  dateLocale,
  canManage,
  isEditing,
  editingText,
  isBusy,
  onStartEdit,
  onCancelEdit,
  onEditingTextChange,
  onSaveEdit,
  onDelete,
}: ProductCommentItemProps) {
  const { t } = useTranslation();

  return (
    <article className="product-comment-item">
      <UserAvatar background={comment.author_avatar_background} letter={comment.author_avatar_letter} size="medium" />
      <div className="product-comment-body">
        <div className="product-comment-meta">
          <strong>{comment.author_name}</strong>
          <time dateTime={comment.created_at}>
            {new Date(comment.created_at).toLocaleDateString(dateLocale, {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </time>
        </div>
        {isEditing ? (
          <form className="product-comment-edit-form" onSubmit={onSaveEdit}>
            <textarea
              value={editingText}
              onChange={(event) => onEditingTextChange(event.target.value)}
              rows={3}
              maxLength={2000}
              minLength={2}
              aria-label={t("productDetail.editCommentAria")}
              disabled={isBusy}
            />
            <div className="product-comment-actions">
              <button type="button" className="is-quiet" onClick={onCancelEdit} disabled={isBusy}>
                {t("productDetail.cancelEdit")}
              </button>
              <button type="submit" disabled={isBusy || editingText.trim().length < 2}>
                {isBusy ? t("productDetail.saving") : t("productDetail.save")}
              </button>
            </div>
          </form>
        ) : (
          <p>{comment.text}</p>
        )}
        {canManage && !isEditing && (
          <div className="product-comment-actions">
            <button type="button" className="is-quiet" onClick={() => onStartEdit(comment)} disabled={isBusy}>
              {t("productDetail.edit")}
            </button>
            <button type="button" className="is-danger" onClick={() => onDelete(comment)} disabled={isBusy}>
              {isBusy ? t("productDetail.deleting") : t("productDetail.delete")}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
