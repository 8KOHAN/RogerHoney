import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { ProductComment } from "../../../../../entities/product/model/types";
import { normalizeLanguage } from "../../../../../shared/i18n";
import { readableApiError } from "../../../../../shared/api/client";
import { useAuth } from "../../../../../features/auth/model/AuthProvider";
import {
  createProductComment,
  deleteProductComment,
  getProductComments,
  getProductCommentReplies,
  updateCommentPermission,
  updateProductComment,
} from "../../../../../features/comments/api/commentsApi";
import { ProductCommentForm } from "../product-comment-form/ProductCommentForm";
import { ProductCommentItem } from "../product-comment-item/ProductCommentItem";
import "./ProductComments.css";

type ProductCommentsProps = {
  productId: number;
};

const ROOT_PAGE_SIZE = 20;
const REPLY_PAGE_SIZE = 10;

export function ProductComments({ productId }: ProductCommentsProps) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [comments, setComments] = useState<ProductComment[]>([]);
  const [totalCommentCount, setTotalCommentCount] = useState(0);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsLoadingMore, setCommentsLoadingMore] = useState(false);
  const [rootPage, setRootPage] = useState(1);
  const [hasMoreRootComments, setHasMoreRootComments] = useState(false);
  const [expandedReplyIds, setExpandedReplyIds] = useState<Set<number>>(() => new Set());
  const [loadedReplyIds, setLoadedReplyIds] = useState<Set<number>>(() => new Set());
  const [replyPageByParent, setReplyPageByParent] = useState<Record<number, number>>({});
  const [hasMoreRepliesByParent, setHasMoreRepliesByParent] = useState<Record<number, boolean>>({});
  const [replyLoadingIds, setReplyLoadingIds] = useState<Set<number>>(() => new Set());
  const [commentText, setCommentText] = useState("");
  const [commentError, setCommentError] = useState("");
  const [commentNotice, setCommentNotice] = useState("");
  const [isSendingComment, setIsSendingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [replyingToCommentId, setReplyingToCommentId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [busyCommentId, setBusyCommentId] = useState<number | null>(null);
  const [busyPermissionUserId, setBusyPermissionUserId] = useState<number | null>(null);
  const locale = normalizeLanguage(i18n.resolvedLanguage ?? i18n.language);
  const dateLocale = locale === "uk" ? "uk-UA" : "en-US";
  const isAdmin = user?.role === "admin";
  const canComment = Boolean(user && (isAdmin || user.can_comment));

  const rootComments = useMemo(
    () => comments.filter((comment) => comment.parent_id === null),
    [comments],
  );

  const repliesByParent = useMemo(() => {
    const grouped = new Map<number, ProductComment[]>();
    comments.forEach((comment) => {
      if (comment.parent_id === null) return;
      const replies = grouped.get(comment.parent_id) ?? [];
      replies.push(comment);
      grouped.set(comment.parent_id, replies);
    });
    return grouped;
  }, [comments]);

  const loadRootPage = useCallback(async (page: number, append: boolean, isActive: () => boolean = () => true) => {
    if (append) setCommentsLoadingMore(true);
    else setCommentsLoading(true);
    setCommentError("");

    try {
      const result = await getProductComments(productId, page, ROOT_PAGE_SIZE);
      if (!isActive()) return;
      setComments((current) => {
        const incoming = result.results.filter((item) => !current.some((existing) => existing.id === item.id));
        return append ? [...current, ...incoming] : result.results;
      });
      setTotalCommentCount(result.total_count);
      setRootPage(page);
      setHasMoreRootComments(Boolean(result.next));
    } catch (requestError) {
      if (isActive()) setCommentError(readableApiError(requestError));
    } finally {
      if (isActive()) {
        setCommentsLoading(false);
        setCommentsLoadingMore(false);
      }
    }
  }, [productId]);

  useEffect(() => {
    let active = true;
    setComments([]);
    setTotalCommentCount(0);
    setRootPage(1);
    setHasMoreRootComments(false);
    setExpandedReplyIds(new Set());
    setLoadedReplyIds(new Set());
    setReplyPageByParent({});
    setHasMoreRepliesByParent({});
    setReplyLoadingIds(new Set());
    setCommentError("");
    setCommentNotice("");
    setEditingCommentId(null);
    setEditingCommentText("");
    setReplyingToCommentId(null);
    setReplyText("");
    void loadRootPage(1, false, () => active);
    return () => { active = false; };
  }, [productId, loadRootPage]);

  const loadReplies = async (parentId: number, page: number, append: boolean) => {
    if (replyLoadingIds.has(parentId)) return;
    setReplyLoadingIds((current) => new Set(current).add(parentId));
    setCommentError("");
    try {
      const result = await getProductCommentReplies(productId, parentId, page, REPLY_PAGE_SIZE);
      setComments((current) => {
        const incoming = result.results.filter((item) => !current.some((existing) => existing.id === item.id));
        if (append) return [...current, ...incoming];
        return [...current.filter((item) => item.parent_id !== parentId), ...incoming];
      });
      setTotalCommentCount(result.total_count);
      setLoadedReplyIds((current) => new Set(current).add(parentId));
      setReplyPageByParent((current) => ({ ...current, [parentId]: page }));
      setHasMoreRepliesByParent((current) => ({ ...current, [parentId]: Boolean(result.next) }));
    } catch (requestError) {
      setCommentError(readableApiError(requestError));
    } finally {
      setReplyLoadingIds((current) => {
        const next = new Set(current);
        next.delete(parentId);
        return next;
      });
    }
  };

  const toggleReplies = (comment: ProductComment) => {
    if (expandedReplyIds.has(comment.id)) {
      setExpandedReplyIds((current) => {
        const next = new Set(current);
        next.delete(comment.id);
        return next;
      });
      return;
    }
    setExpandedReplyIds((current) => new Set(current).add(comment.id));
    if (!loadedReplyIds.has(comment.id)) void loadReplies(comment.id, 1, false);
  };

  const loadMoreRootComments = () => {
    if (!commentsLoadingMore && hasMoreRootComments) void loadRootPage(rootPage + 1, true);
  };

  const submitComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!commentText.trim()) return;
    setCommentError("");
    setCommentNotice("");
    setIsSendingComment(true);
    try {
      const created = await createProductComment(productId, commentText.trim());
      setComments((current) => [created, ...current]);
      setTotalCommentCount((count) => count + 1);
      setCommentText("");
    } catch (requestError) {
      setCommentError(readableApiError(requestError));
    } finally {
      setIsSendingComment(false);
    }
  };

  const submitReply = async (event: FormEvent<HTMLFormElement>, parent: ProductComment) => {
    event.preventDefault();
    if (!replyText.trim()) return;
    setCommentError("");
    setCommentNotice("");
    setIsSendingReply(true);
    try {
      const created = await createProductComment(productId, replyText.trim(), parent.id);
      setComments((current) => {
        const commentsById = new Map<number, ProductComment>(
          current.map((item): [number, ProductComment] => [item.id, item]),
        );
        const ancestorIds = new Set<number>();
        let ancestorId: number | null = parent.id;

        while (ancestorId !== null && !ancestorIds.has(ancestorId)) {
          ancestorIds.add(ancestorId);
          ancestorId = commentsById.get(ancestorId)?.parent_id ?? null;
        }

        return [
          created,
          ...current.map((item) => ancestorIds.has(item.id)
            ? { ...item, reply_count: item.reply_count + 1 }
            : item),
        ];
      });
      setTotalCommentCount((count) => count + 1);
      setExpandedReplyIds((current) => new Set(current).add(parent.id));
      if (!loadedReplyIds.has(parent.id)) {
        setLoadedReplyIds((current) => new Set(current).add(parent.id));
        setReplyPageByParent((current) => ({ ...current, [parent.id]: 1 }));
        setHasMoreRepliesByParent((current) => ({ ...current, [parent.id]: false }));
      }
      setReplyText("");
      setReplyingToCommentId(null);
    } catch (requestError) {
      setCommentError(readableApiError(requestError));
    } finally {
      setIsSendingReply(false);
    }
  };

  const canManageComment = (comment: ProductComment) =>
    Boolean(user && (isAdmin || user.id === comment.author_id));

  const beginEditComment = (comment: ProductComment) => {
    setEditingCommentId(comment.id);
    setEditingCommentText(comment.text);
    setCommentError("");
    setCommentNotice("");
  };

  const cancelEditComment = () => {
    setEditingCommentId(null);
    setEditingCommentText("");
  };

  const beginReply = (comment: ProductComment) => {
    setReplyingToCommentId(comment.id);
    setReplyText("");
    setCommentError("");
    setCommentNotice("");
    setExpandedReplyIds((current) => new Set(current).add(comment.id));
    if (!loadedReplyIds.has(comment.id)) void loadReplies(comment.id, 1, false);
  };

  const cancelReply = () => {
    setReplyingToCommentId(null);
    setReplyText("");
  };

  const saveEditedComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (editingCommentId === null || editingCommentText.trim().length < 2) return;
    setBusyCommentId(editingCommentId);
    setCommentError("");
    try {
      const updated = await updateProductComment(editingCommentId, editingCommentText.trim());
      setComments((current) => current.map((comment) => comment.id === updated.id ? { ...comment, ...updated } : comment));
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
    setCommentNotice("");
    try {
      await deleteProductComment(comment.id);
      await loadRootPage(1, false);
      setExpandedReplyIds(new Set());
      setLoadedReplyIds(new Set());
      setReplyPageByParent({});
      setHasMoreRepliesByParent({});
      if (editingCommentId === comment.id) cancelEditComment();
      if (replyingToCommentId === comment.id) cancelReply();
    } catch (requestError) {
      setCommentError(readableApiError(requestError));
    } finally {
      setBusyCommentId(null);
    }
  };

  const toggleCommentAuthorPermission = async (comment: ProductComment) => {
    setBusyPermissionUserId(comment.author_id);
    setCommentError("");
    setCommentNotice("");
    try {
      const updated = await updateCommentPermission(comment.author_id, !comment.author_can_comment);
      setComments((current) => current.map((item) => item.author_id === updated.id
        ? { ...item, author_can_comment: updated.can_comment }
        : item));
      setCommentNotice(updated.can_comment
        ? t("adminComments.allowedAgain", { name: updated.display_name })
        : t("adminComments.blockedNow", { name: updated.display_name }));
    } catch (requestError) {
      setCommentError(readableApiError(requestError));
    } finally {
      setBusyPermissionUserId(null);
    }
  };

  return (
    <section className="product-comments-section" aria-labelledby="product-comments-title">
      <div className="product-comments-heading">
        <div>
          <span>{t("productDetail.customerThoughts")}</span>
          <h2 id="product-comments-title">{t("productDetail.comments")} <small>{totalCommentCount}</small></h2>
        </div>
        <p>{t("productDetail.commentPrompt")}</p>
      </div>

      <ProductCommentForm
        avatarBackground={user?.avatar_background}
        avatarLetter={user?.avatar_letter}
        canComment={canComment}
        commentText={commentText}
        isSending={isSendingComment}
        onCommentTextChange={setCommentText}
        onSubmit={(event) => void submitComment(event)}
      />
      {user && !canComment && (
        <p className="product-comments-locked" role="status">{t("productDetail.locked")}</p>
      )}
      {commentError && <p className="product-comments-error" role="alert">{commentError}</p>}
      {commentNotice && <p className="product-comments-notice" role="status">{commentNotice}</p>}

      <div className="product-comments-list">
        {commentsLoading && <p className="product-comments-empty">{t("common.loadingComments")}</p>}
        {!commentsLoading && rootComments.length === 0 && (
          <p className="product-comments-empty">{t("productDetail.noComments")}</p>
        )}
        {rootComments.map((comment) => (
          <ProductCommentItem
            key={comment.id}
            comment={comment}
            depth={0}
            replies={repliesByParent.get(comment.id) ?? []}
            repliesByParent={repliesByParent}
            expandedReplyIds={expandedReplyIds}
            hasMoreRepliesByParent={hasMoreRepliesByParent}
            replyLoadingIds={replyLoadingIds}
            onToggleReplies={toggleReplies}
            onLoadMoreReplies={(parentId) => void loadReplies(parentId, (replyPageByParent[parentId] ?? 1) + 1, true)}
            dateLocale={dateLocale}
            canManage={canManageComment(comment)}
            isAdmin={isAdmin}
            currentUserId={user?.id}
            canReply={canComment}
            editingCommentId={editingCommentId}
            editingText={editingCommentText}
            busyCommentId={busyCommentId}
            busyPermissionUserId={busyPermissionUserId}
            replyingToCommentId={replyingToCommentId}
            replyText={replyText}
            isSendingReply={isSendingReply}
            onStartEdit={beginEditComment}
            onCancelEdit={cancelEditComment}
            onEditingTextChange={setEditingCommentText}
            onSaveEdit={(event) => void saveEditedComment(event)}
            onDelete={(item) => void removeComment(item)}
            onStartReply={beginReply}
            onCancelReply={cancelReply}
            onReplyTextChange={setReplyText}
            onSubmitReply={(event, parent) => void submitReply(event, parent)}
            onToggleCommentPermission={(item) => void toggleCommentAuthorPermission(item)}
          />
        ))}
        {!commentsLoading && hasMoreRootComments && (
          <button type="button" className="product-comments-load-more" onClick={loadMoreRootComments} disabled={commentsLoadingMore}>
            {commentsLoadingMore ? t("productDetail.loadingMoreComments") : t("productDetail.loadMoreComments")}
          </button>
        )}
      </div>
    </section>
  );
}
