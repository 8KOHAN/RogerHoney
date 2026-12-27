import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { ProductComment } from "../../../../../entities/product/model/types";
import { UserAvatar } from "../../../../../shared/ui/data-display/UserAvatar";
import "./ProductCommentItem.css";

const REPLY_REFERENCE_COLOR_COUNT = 6;

function getReplyReferenceColorIndex(authorName: string): number {
  let hash = 0;
  for (const character of authorName.toLocaleLowerCase()) {
    hash = (hash * 31 + character.charCodeAt(0)) % REPLY_REFERENCE_COLOR_COUNT;
  }
  return hash;
}

type ProductCommentItemProps = {
  comment: ProductComment;
  dateLocale: string;
  canManage: boolean;
  isAdmin: boolean;
  currentUserId?: number;
  canReply: boolean;
  isInThread?: boolean;
  isHighlighted?: boolean;
  isReplyTargetLoading?: boolean;
  editingCommentId: number | null;
  editingText: string;
  busyCommentId: number | null;
  busyPermissionUserId: number | null;
  onStartEdit: (comment: ProductComment) => void;
  onCancelEdit: () => void;
  onEditingTextChange: (value: string) => void;
  onSaveEdit: (event: FormEvent<HTMLFormElement>) => void;
  onDelete: (comment: ProductComment) => void;
  onStartReply: (comment: ProductComment) => void;
  onNavigateToReplyTarget: (comment: ProductComment) => void;
  onOpenThread: (comment: ProductComment) => void;
  onToggleCommentPermission: (comment: ProductComment) => void;
};

export function ProductCommentItem({
  comment,
  dateLocale,
  canManage,
  isAdmin,
  currentUserId,
  canReply,
  isInThread = false,
  isHighlighted = false,
  isReplyTargetLoading = false,
  editingCommentId,
  editingText,
  busyCommentId,
  busyPermissionUserId,
  onStartEdit,
  onCancelEdit,
  onEditingTextChange,
  onSaveEdit,
  onDelete,
  onStartReply,
  onNavigateToReplyTarget,
  onOpenThread,
  onToggleCommentPermission,
}: ProductCommentItemProps) {
  const { t } = useTranslation();
  const isEditing = editingCommentId === comment.id;
  const isBusy = busyCommentId === comment.id;
  const isPermissionBusy = busyPermissionUserId === comment.author_id;
  const isReply = comment.parent_id !== null;
  const canBlockAuthor = isAdmin && comment.author_role === "user" && comment.author_id !== currentUserId;
  const replyReferenceColorIndex = getReplyReferenceColorIndex(comment.reply_to_author_name);

  return (
    <article
      id={`product-comment-${comment.id}`}
      className={`product-comment-item${isReply ? " is-reply" : ""}${isInThread && !isReply ? " is-thread-root" : ""}${isHighlighted ? " is-navigation-target" : ""}`}
    >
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

        {isReply && comment.reply_to_id !== null && comment.reply_to_id !== comment.parent_id && (
          <div
            className="product-comment-reply-reference"
            role="button"
            tabIndex={0}
            aria-disabled={isReplyTargetLoading}
            data-reply-color={replyReferenceColorIndex}
            aria-label={t("productDetail.goToRepliedMessage", { author: comment.reply_to_author_name })}
            onClick={() => {
              if (!isReplyTargetLoading) onNavigateToReplyTarget(comment);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                if (!isReplyTargetLoading) onNavigateToReplyTarget(comment);
              }
            }}
          >
            <span className="product-comment-reply-reference-author">
              {comment.reply_to_author_name}
            </span>
            <span className="product-comment-reply-reference-text">{comment.reply_to_text}</span>
          </div>
        )}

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
          <p className="product-comment-text">{comment.text}</p>
        )}

        {!isEditing && (
          <div className="product-comment-actions">
            {canReply && (
              <button type="button" className="is-quiet" onClick={() => onStartReply(comment)} disabled={isBusy}>
                {t("productDetail.reply")}
              </button>
            )}
            {!isInThread && comment.reply_count > 0 && (
              <button type="button" className="product-comment-open-thread" onClick={() => onOpenThread(comment)}>
                {t("productDetail.viewReplies", { count: comment.reply_count })}
                <span aria-hidden="true">→</span>
              </button>
            )}
            {canManage && (
              <>
                <button type="button" className="is-quiet" onClick={() => onStartEdit(comment)} disabled={isBusy}>
                  {t("productDetail.edit")}
                </button>
                <button type="button" className="is-danger" onClick={() => onDelete(comment)} disabled={isBusy}>
                  {isBusy ? t("productDetail.deleting") : t("productDetail.delete")}
                </button>
              </>
            )}
            {canBlockAuthor && (
              <button
                type="button"
                className={comment.author_can_comment ? "is-danger" : "is-quiet"}
                onClick={() => onToggleCommentPermission(comment)}
                disabled={busyPermissionUserId !== null}
                aria-label={comment.author_can_comment
                  ? t("adminComments.blockCommentAuthor", { name: comment.author_name })
                  : t("adminComments.unblockCommentAuthor", { name: comment.author_name })}
              >
                {isPermissionBusy
                  ? t("adminComments.saving")
                  : comment.author_can_comment ? t("adminComments.block") : t("adminComments.allow")}
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
