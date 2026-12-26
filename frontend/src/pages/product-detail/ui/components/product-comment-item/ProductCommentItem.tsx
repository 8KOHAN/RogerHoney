import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { ProductComment } from "../../../../../entities/product/model/types";
import { UserAvatar } from "../../../../../shared/ui/data-display/UserAvatar";
import "./ProductCommentItem.css";

const MAX_COMMENT_NESTING_LEVEL = 4;

type ProductCommentItemProps = {
  depth: number;
  comment: ProductComment;
  replies: ProductComment[];
  repliesByParent: Map<number, ProductComment[]>;
  expandedReplyIds: Set<number>;
  hasMoreRepliesByParent: Record<number, boolean>;
  replyLoadingIds: Set<number>;
  onToggleReplies: (comment: ProductComment) => void;
  onLoadMoreReplies: (parentId: number) => void;
  dateLocale: string;
  canManage: boolean;
  isAdmin: boolean;
  currentUserId?: number;
  canReply: boolean;
  editingCommentId: number | null;
  editingText: string;
  busyCommentId: number | null;
  busyPermissionUserId: number | null;
  replyingToCommentId: number | null;
  replyText: string;
  isSendingReply: boolean;
  onStartEdit: (comment: ProductComment) => void;
  onCancelEdit: () => void;
  onEditingTextChange: (value: string) => void;
  onSaveEdit: (event: FormEvent<HTMLFormElement>) => void;
  onDelete: (comment: ProductComment) => void;
  onStartReply: (comment: ProductComment) => void;
  onCancelReply: () => void;
  onReplyTextChange: (value: string) => void;
  onSubmitReply: (event: FormEvent<HTMLFormElement>, parent: ProductComment) => void;
  onToggleCommentPermission: (comment: ProductComment) => void;
};

export function ProductCommentItem(props: ProductCommentItemProps) {
  const {
    comment, replies, repliesByParent, expandedReplyIds,
    hasMoreRepliesByParent, replyLoadingIds, onToggleReplies, onLoadMoreReplies,
    dateLocale, canManage, isAdmin, currentUserId, canReply, editingCommentId,
    editingText, busyCommentId, busyPermissionUserId, replyingToCommentId,
    replyText, isSendingReply, onStartEdit, onCancelEdit, onEditingTextChange,
    onSaveEdit, onDelete, onStartReply, onCancelReply, onReplyTextChange,
    onSubmitReply, onToggleCommentPermission,
  } = props;
  const { t } = useTranslation();
  const isEditing = editingCommentId === comment.id;
  const isBusy = busyCommentId === comment.id;
  const isPermissionBusy = busyPermissionUserId === comment.author_id;
  const isAtMaxNestingLevel = props.depth >= MAX_COMMENT_NESTING_LEVEL - 1;
  const isReplyFormOpen = !isAtMaxNestingLevel && replyingToCommentId === comment.id;
  const isRepliesExpanded = !isAtMaxNestingLevel && expandedReplyIds.has(comment.id);
  const isRepliesLoading = replyLoadingIds.has(comment.id);
  const canBlockAuthor = isAdmin && comment.author_role === "user" && comment.author_id !== currentUserId;

  return (
    <article className={`product-comment-item${comment.parent_id !== null ? " is-reply" : ""}`}>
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

        {!isEditing && (
          <div className="product-comment-actions">
            {canReply && !isAtMaxNestingLevel && (
              <button type="button" className="is-quiet" onClick={() => onStartReply(comment)} disabled={isBusy}>
                {t("productDetail.reply")}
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

        {isReplyFormOpen && !isAtMaxNestingLevel && (
          <form className="product-comment-reply-form" onSubmit={(event) => onSubmitReply(event, comment)}>
            <textarea
              value={replyText}
              onChange={(event) => onReplyTextChange(event.target.value)}
              rows={2}
              maxLength={2000}
              minLength={2}
              placeholder={t("productDetail.replyPlaceholder")}
              aria-label={t("productDetail.replyAria", { author: comment.author_name })}
              disabled={isSendingReply}
              autoFocus
            />
            <div className="product-comment-actions">
              <button type="button" className="is-quiet" onClick={onCancelReply} disabled={isSendingReply}>
                {t("productDetail.cancelReply")}
              </button>
              <button type="submit" disabled={isSendingReply || replyText.trim().length < 2}>
                {isSendingReply ? t("productDetail.sendingReply") : t("productDetail.sendReply")}
              </button>
            </div>
          </form>
        )}
      </div>

      {!isEditing && !isAtMaxNestingLevel && comment.reply_count > 0 && !isRepliesExpanded && (
        <div className="product-comment-thread-control">
          <button
            type="button"
            className="product-comment-thread-toggle"
            onClick={() => onToggleReplies(comment)}
            aria-expanded={false}
            aria-controls={`comment-replies-${comment.id}`}
            aria-label={isRepliesLoading
              ? t("productDetail.loadingReplies")
              : t("productDetail.viewReplies", { count: comment.reply_count })}
            disabled={isRepliesLoading}
          >
            <span className="product-comment-thread-chevron" aria-hidden="true" />
            <span>
              {isRepliesLoading
                ? t("productDetail.loadingReplies")
                : t("productDetail.viewReplies", { count: comment.reply_count })}
            </span>
          </button>
        </div>
      )}

      {isRepliesExpanded && !isAtMaxNestingLevel && (
        <div className="product-comment-replies" id={`comment-replies-${comment.id}`}>
          <div className="product-comment-replies-content">
            {isRepliesLoading && replies.length === 0 && (
              <p className="product-comment-replies-status">{t("productDetail.loadingReplies")}</p>
            )}
            {replies.map((reply) => (
              <ProductCommentItem
                key={reply.id}
                {...props}
                comment={reply}
                depth={props.depth + 1}
                replies={repliesByParent.get(reply.id) ?? []}
                canManage={Boolean(isAdmin || reply.author_id === currentUserId)}
              />
            ))}
            {hasMoreRepliesByParent[comment.id] && (
              <button
                type="button"
                className="product-comment-load-more-replies"
                onClick={() => onLoadMoreReplies(comment.id)}
                disabled={isRepliesLoading}
              >
                {isRepliesLoading ? t("productDetail.loadingReplies") : t("productDetail.loadMoreReplies")}
              </button>
            )}
            <button
              type="button"
              className="product-comment-thread-toggle product-comment-thread-collapse"
              onClick={() => onToggleReplies(comment)}
              aria-expanded={true}
              aria-controls={`comment-replies-${comment.id}`}
              aria-label={t("productDetail.hideReplies", { count: comment.reply_count })}
            >
              <span className="product-comment-thread-chevron" aria-hidden="true" />
              <span>{t("productDetail.hideReplies", { count: comment.reply_count })}</span>
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
