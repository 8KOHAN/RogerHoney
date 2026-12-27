import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import type { ProductComment } from "../../../../../entities/product/model/types";
import { normalizeLanguage } from "../../../../../shared/i18n";
import { readableApiError } from "../../../../../shared/api/client";
import { useAuth } from "../../../../../features/auth/model/AuthProvider";
import {
  createProductComment,
  deleteProductComment,
  getProductComments,
  getProductCommentReplies,
  getProductCommentById,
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
  const { user, isLoading: authLoading } = useAuth();
  const location = useLocation();
  const [comments, setComments] = useState<ProductComment[]>([]);
  const [threadReplies, setThreadReplies] = useState<ProductComment[]>([]);
  const [totalCommentCount, setTotalCommentCount] = useState(0);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsLoadingMore, setCommentsLoadingMore] = useState(false);
  const [rootPage, setRootPage] = useState(1);
  const [hasMoreRootComments, setHasMoreRootComments] = useState(false);
  const [activeThreadId, setActiveThreadId] = useState<number | null>(null);
  const [replyPage, setReplyPage] = useState(1);
  const [hasMoreReplies, setHasMoreReplies] = useState(false);
  const [threadLoading, setThreadLoading] = useState(false);
  const [replyTargetId, setReplyTargetId] = useState<number | null>(null);
  const [commentText, setCommentText] = useState("");
  const [commentError, setCommentError] = useState("");
  const [commentNotice, setCommentNotice] = useState("");
  const [isSendingComment, setIsSendingComment] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [busyCommentId, setBusyCommentId] = useState<number | null>(null);
  const [busyPermissionUserId, setBusyPermissionUserId] = useState<number | null>(null);
  const [pendingNavigation, setPendingNavigation] = useState<{ commentId: number } | null>(null);
  const [highlightedCommentId, setHighlightedCommentId] = useState<number | null>(null);
  const [loadingReplyTargetId, setLoadingReplyTargetId] = useState<number | null>(null);
  const threadRequestIdRef = useRef(0);
  const replyNavigationRequestIdRef = useRef(0);
  const highlightTimeoutRef = useRef<number | null>(null);

  const locale = normalizeLanguage(i18n.resolvedLanguage ?? i18n.language);
  const dateLocale = locale === "uk" ? "uk-UA" : "en-US";
  const isAdmin = user?.role === "admin";
  const canComment = Boolean(user && (isAdmin || user.can_comment));

  const rootComments = useMemo(
    () => comments.filter((comment) => comment.parent_id === null),
    [comments],
  );
  const activeThread = rootComments.find((comment) => comment.id === activeThreadId) ?? null;
  const authenticationPrompt = (
    <div className="product-comments-auth-required" role="status">
      <p>{t("productDetail.signInToComment")}</p>
      <div>
        <Link to="/login" state={{ from: location.pathname }}>{t("auth.login")}</Link>
        <span aria-hidden="true">·</span>
        <Link to="/register" state={{ from: location.pathname }}>{t("auth.createAccount")}</Link>
      </div>
    </div>
  );
  const replyTarget = replyTargetId === activeThreadId
    ? activeThread
    : threadReplies.find((comment) => comment.id === replyTargetId) ?? null;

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
    threadRequestIdRef.current += 1;
    replyNavigationRequestIdRef.current += 1;
    setPendingNavigation(null);
    setHighlightedCommentId(null);
    setLoadingReplyTargetId(null);
    setComments([]);
    setThreadReplies([]);
    setTotalCommentCount(0);
    setRootPage(1);
    setHasMoreRootComments(false);
    setActiveThreadId(null);
    setReplyPage(1);
    setHasMoreReplies(false);
    setThreadLoading(false);
    setReplyTargetId(null);
    setCommentError("");
    setCommentNotice("");
    setCommentText("");
    setReplyText("");
    setEditingCommentId(null);
    setEditingCommentText("");
    void loadRootPage(1, false, () => active);
    return () => {
      active = false;
      threadRequestIdRef.current += 1;
      replyNavigationRequestIdRef.current += 1;
    };
  }, [productId, loadRootPage]);

  useEffect(() => {
    if (pendingNavigation === null || activeThreadId === null) return;

    const targetId = pendingNavigation.commentId;
    const frameId = window.requestAnimationFrame(() => {
      const target = document.getElementById(`product-comment-${targetId}`);
      if (!target) {
        setPendingNavigation(null);
        return;
      }

      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "center",
      });
      setHighlightedCommentId(targetId);
      if (highlightTimeoutRef.current !== null) {
        window.clearTimeout(highlightTimeoutRef.current);
      }
      highlightTimeoutRef.current = window.setTimeout(() => {
        setHighlightedCommentId((current) => current === targetId ? null : current);
        highlightTimeoutRef.current = null;
      }, 1700);
      setPendingNavigation(null);
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [pendingNavigation, activeThreadId, threadReplies]);

  useEffect(() => () => {
    if (highlightTimeoutRef.current !== null) {
      window.clearTimeout(highlightTimeoutRef.current);
    }
  }, []);

  const loadThreadPage = async (rootId: number, page: number, append: boolean, requestId: number) => {
    setThreadLoading(true);
    setCommentError("");
    try {
      const result = await getProductCommentReplies(productId, rootId, page, REPLY_PAGE_SIZE);
      if (requestId !== threadRequestIdRef.current) return;
      setThreadReplies((current) => {
        const incoming = result.results.filter((item) => !current.some((existing) => existing.id === item.id));
        const merged = append
          ? [...current, ...incoming]
          : [...result.results, ...current.filter((item) => !result.results.some((loaded) => loaded.id === item.id))];
        return merged.sort((left, right) => {
          const dateDifference = new Date(left.created_at).getTime() - new Date(right.created_at).getTime();
          return dateDifference || left.id - right.id;
        });
      });
      setReplyPage(page);
      setHasMoreReplies(Boolean(result.next));
    } catch (requestError) {
      if (requestId === threadRequestIdRef.current) setCommentError(readableApiError(requestError));
    } finally {
      if (requestId === threadRequestIdRef.current) setThreadLoading(false);
    }
  };

  const openThread = (root: ProductComment, initialReplyTarget?: ProductComment) => {
    const requestId = ++threadRequestIdRef.current;
    replyNavigationRequestIdRef.current += 1;
    setPendingNavigation(null);
    setHighlightedCommentId(null);
    setLoadingReplyTargetId(null);
    setActiveThreadId(root.id);
    setThreadReplies([]);
    setReplyPage(1);
    setHasMoreReplies(false);
    setReplyTargetId(initialReplyTarget && initialReplyTarget.id !== root.id ? initialReplyTarget.id : null);
    setReplyText("");
    setCommentError("");
    setCommentNotice("");
    void loadThreadPage(root.id, 1, false, requestId);
  };

  const closeThread = () => {
    threadRequestIdRef.current += 1;
    replyNavigationRequestIdRef.current += 1;
    setPendingNavigation(null);
    setHighlightedCommentId(null);
    setLoadingReplyTargetId(null);
    setActiveThreadId(null);
    setThreadReplies([]);
    setReplyTargetId(null);
    setReplyText("");
    setThreadLoading(false);
  };

  const loadMoreRootComments = () => {
    if (!commentsLoadingMore && hasMoreRootComments) void loadRootPage(rootPage + 1, true);
  };

  const loadMoreThreadReplies = () => {
    if (activeThreadId !== null && !threadLoading && hasMoreReplies) {
      void loadThreadPage(activeThreadId, replyPage + 1, true, threadRequestIdRef.current);
    }
  };

  const submitComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (commentText.trim().length < 2) return;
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

  const beginReply = (comment: ProductComment) => {
    const root = comment.parent_id === null
      ? comment
      : rootComments.find((item) => item.id === comment.parent_id);
    if (!root) return;

    if (activeThreadId !== root.id) {
      openThread(root, comment);
      return;
    }

    setReplyTargetId(comment.id === root.id ? null : comment.id);
    setReplyText("");
    setCommentError("");
    setCommentNotice("");
  };

  const navigateToReplyTarget = async (comment: ProductComment) => {
    const targetId = comment.reply_to_id;
    if (targetId === null || activeThreadId === null) return;

    const requestId = ++replyNavigationRequestIdRef.current;
    setLoadingReplyTargetId(null);
    setCommentError("");

    if (targetId === activeThreadId) {
      setPendingNavigation({ commentId: targetId });
      return;
    }

    const loadedTarget = threadReplies.find((item) => item.id === targetId);
    if (loadedTarget) {
      setPendingNavigation({ commentId: targetId });
      return;
    }

    setLoadingReplyTargetId(targetId);
    try {
      const target = await getProductCommentById(targetId);
      if (requestId !== replyNavigationRequestIdRef.current) return;
      if (target.parent_id !== activeThreadId) return;

      setThreadReplies((current) => {
        if (current.some((item) => item.id === target.id)) return current;
        return [...current, target].sort((left, right) => {
          const dateDifference = new Date(left.created_at).getTime() - new Date(right.created_at).getTime();
          return dateDifference || left.id - right.id;
        });
      });
      setPendingNavigation({ commentId: target.id });
    } catch (requestError) {
      if (requestId === replyNavigationRequestIdRef.current) {
        setCommentError(readableApiError(requestError));
      }
    } finally {
      if (requestId === replyNavigationRequestIdRef.current) {
        setLoadingReplyTargetId(null);
      }
    }
  };

  const cancelReply = () => {
    setReplyTargetId(null);
    setReplyText("");
  };

  const submitReply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (activeThreadId === null || replyText.trim().length < 2) return;
    setCommentError("");
    setCommentNotice("");
    setIsSendingReply(true);
    try {
      const created = await createProductComment(
        productId,
        replyText.trim(),
        activeThreadId,
        replyTarget?.id ?? activeThreadId,
      );
      setThreadReplies((current) => [...current, created]);
      setComments((current) => current.map((item) => item.id === activeThreadId
        ? { ...item, reply_count: item.reply_count + 1 }
        : item));
      setTotalCommentCount((count) => count + 1);
      setReplyText("");
      setReplyTargetId(null);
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

  const saveEditedComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (editingCommentId === null || editingCommentText.trim().length < 2) return;
    setBusyCommentId(editingCommentId);
    setCommentError("");
    try {
      const updated = await updateProductComment(editingCommentId, editingCommentText.trim());
      setComments((current) => current.map((comment) => comment.id === updated.id ? { ...comment, ...updated } : comment));
      setThreadReplies((current) => current.map((comment) => {
        if (comment.id === updated.id) return { ...comment, ...updated };
        if (comment.reply_to_id === updated.id) {
          return { ...comment, reply_to_text: updated.text.slice(0, 180) };
        }
        return comment;
      }));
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
      if (comment.parent_id === null) {
        closeThread();
        await loadRootPage(1, false);
      } else {
        setThreadReplies((current) => current
          .filter((item) => item.id !== comment.id)
          .map((item) => item.reply_to_id === comment.id
            ? { ...item, reply_to_id: null, reply_to_author_name: "", reply_to_text: "" }
            : item));
        setComments((current) => current.map((item) => item.id === comment.parent_id
          ? { ...item, reply_count: Math.max(0, item.reply_count - 1) }
          : item));
        setTotalCommentCount((count) => Math.max(0, count - 1));
      }
      if (editingCommentId === comment.id) cancelEditComment();
      if (replyTargetId === comment.id) cancelReply();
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
      const applyPermission = (item: ProductComment) => item.author_id === updated.id
        ? { ...item, author_can_comment: updated.can_comment }
        : item;
      setComments((current) => current.map(applyPermission));
      setThreadReplies((current) => current.map(applyPermission));
      setCommentNotice(updated.can_comment
        ? t("adminComments.allowedAgain", { name: updated.display_name })
        : t("adminComments.blockedNow", { name: updated.display_name }));
    } catch (requestError) {
      setCommentError(readableApiError(requestError));
    } finally {
      setBusyPermissionUserId(null);
    }
  };

  const itemProps = (comment: ProductComment, isInThread: boolean) => ({
    comment,
    dateLocale,
    canManage: canManageComment(comment),
    isAdmin,
    currentUserId: user?.id,
    canReply: canComment,
    isInThread,
    isHighlighted: highlightedCommentId === comment.id,
    isReplyTargetLoading: loadingReplyTargetId === comment.reply_to_id,
    editingCommentId,
    editingText: editingCommentText,
    busyCommentId,
    busyPermissionUserId,
    onStartEdit: beginEditComment,
    onCancelEdit: cancelEditComment,
    onEditingTextChange: setEditingCommentText,
    onSaveEdit: (event: FormEvent<HTMLFormElement>) => void saveEditedComment(event),
    onDelete: (item: ProductComment) => void removeComment(item),
    onStartReply: beginReply,
    onNavigateToReplyTarget: (item: ProductComment) => void navigateToReplyTarget(item),
    onOpenThread: (item: ProductComment) => openThread(item),
    onToggleCommentPermission: (item: ProductComment) => void toggleCommentAuthorPermission(item),
  });

  return (
    <section className="product-comments-section" aria-labelledby="product-comments-title">
      <div className="product-comments-heading">
        <div>
          <span>{t("productDetail.customerThoughts")}</span>
          <h2 id="product-comments-title">{t("productDetail.comments")} <small>{totalCommentCount}</small></h2>
        </div>
        <p>{t("productDetail.commentPrompt")}</p>
      </div>

      {activeThreadId === null && !authLoading && (
        user ? (
          <ProductCommentForm
            avatarBackground={user.avatar_background}
            avatarLetter={user.avatar_letter}
            canComment={canComment}
            commentText={commentText}
            isSending={isSendingComment}
            onCommentTextChange={setCommentText}
            onSubmit={(event) => void submitComment(event)}
          />
        ) : authenticationPrompt
      )}
      {user && !canComment && (
        <p className="product-comments-locked" role="status">{t("productDetail.locked")}</p>
      )}
      {commentError && <p className="product-comments-error" role="alert">{commentError}</p>}
      {commentNotice && <p className="product-comments-notice" role="status">{commentNotice}</p>}

      <div className="product-comments-list">
        {activeThreadId === null ? (
          <>
            {commentsLoading && <p className="product-comments-empty">{t("common.loadingComments")}</p>}
            {!commentsLoading && rootComments.length === 0 && (
              <p className="product-comments-empty">{t("productDetail.noComments")}</p>
            )}
            {rootComments.map((comment) => (
              <ProductCommentItem key={comment.id} {...itemProps(comment, false)} />
            ))}
            {!commentsLoading && hasMoreRootComments && (
              <button type="button" className="product-comments-load-more" onClick={loadMoreRootComments} disabled={commentsLoadingMore}>
                {commentsLoadingMore ? t("productDetail.loadingMoreComments") : t("productDetail.loadMoreComments")}
              </button>
            )}
          </>
        ) : (
          <div className="product-comment-thread-view">
            <button type="button" className="product-comment-thread-back" onClick={closeThread}>
              <span aria-hidden="true">←</span>
              {t("productDetail.backToComments")}
            </button>
            {activeThread && <ProductCommentItem {...itemProps(activeThread, true)} />}
            <div className="product-comment-thread-messages" aria-live="polite">
              {threadLoading && threadReplies.length === 0 && (
                <p className="product-comment-replies-status">{t("productDetail.loadingReplies")}</p>
              )}
              {!threadLoading && threadReplies.length === 0 && (
                <p className="product-comment-replies-status">{t("productDetail.noReplies")}</p>
              )}
              {threadReplies.map((reply) => (
                <ProductCommentItem key={reply.id} {...itemProps(reply, true)} />
              ))}
              {hasMoreReplies && (
                <button
                  type="button"
                  className="product-comment-load-more-replies"
                  onClick={loadMoreThreadReplies}
                  disabled={threadLoading}
                >
                  {threadLoading ? t("productDetail.loadingReplies") : t("productDetail.loadOlderReplies")}
                </button>
              )}
            </div>
            {!authLoading && !user && activeThread && authenticationPrompt}
            {canComment && activeThread && (
              <form className="product-comment-reply-form" onSubmit={(event) => void submitReply(event)}>
                {replyTarget && (
                  <div className="product-comment-replying-banner">
                    <div>
                      <strong>{t("productDetail.replyingTo", { author: replyTarget.author_name })}</strong>
                      <span>{replyTarget.text.slice(0, 180)}</span>
                    </div>
                    <button type="button" onClick={cancelReply} aria-label={t("productDetail.cancelReply")}>×</button>
                  </div>
                )}
                <textarea
                  value={replyText}
                  onChange={(event) => setReplyText(event.target.value)}
                  rows={2}
                  maxLength={2000}
                  minLength={2}
                  placeholder={t("productDetail.replyPlaceholder")}
                  aria-label={t("productDetail.replyAria", { author: replyTarget?.author_name ?? activeThread.author_name })}
                  disabled={isSendingReply}
                />
                <div className="product-comment-reply-compose-bottom">
                  <span>{replyText.length}/2000</span>
                  <div>
                    {replyTarget && (
                      <button type="button" className="is-quiet" onClick={cancelReply} disabled={isSendingReply}>
                        {t("productDetail.cancelReply")}
                      </button>
                    )}
                    <button type="submit" disabled={isSendingReply || replyText.trim().length < 2}>
                      {isSendingReply ? t("productDetail.sendingReply") : t("productDetail.sendReply")}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
