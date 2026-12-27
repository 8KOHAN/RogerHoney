import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Category } from "../../../entities/category/model/types";
import { getCategoryPath } from "../../../entities/category/lib/getCategoryPath";
import type { CommentPermissionUser } from "../../../entities/user/model/types";
import type { ProductComment } from "../../../entities/product/model/types";
import { getCategories } from "../../../entities/category/api/categoriesApi";
import {
    deleteProductComment,
    getAdminComments,
    getCommentPermissionUsers,
    updateCommentPermission,
} from "../api/commentsApi";
import { readableApiError } from "../../../shared/api/client";
import { UserAvatar } from "../../../shared/ui/data-display/UserAvatar";
import { DropdownSelect } from "../../../shared/ui/dropdown-select/DropdownSelect";
import "./CommentManagement.css";

export function CommentManagement() {
    const { t, i18n } = useTranslation();
    const locale = i18n.resolvedLanguage === "uk" ? "uk-UA" : "en-US";
    const [comments, setComments] = useState<ProductComment[]>([]);
    const [users, setUsers] = useState<CommentPermissionUser[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
    const [isCommentsLoading, setIsCommentsLoading] = useState(true);
    const [isUsersLoading, setIsUsersLoading] = useState(true);
    const [busyId, setBusyId] = useState<number | null>(null);
    const [busyCommentPermissionUserId, setBusyCommentPermissionUserId] = useState<number | null>(null);
    const [commentsReloadKey, setCommentsReloadKey] = useState(0);
    const [supportReloadKey, setSupportReloadKey] = useState(0);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        let active = true;
        setIsCommentsLoading(true);
        setError("");

        getAdminComments(selectedCategoryId)
            .then((loadedComments) => {
                if (active) setComments(loadedComments);
            })
            .catch((requestError) => {
                if (active) setError(readableApiError(requestError));
            })
            .finally(() => {
                if (active) setIsCommentsLoading(false);
            });

        return () => { active = false; };
    }, [selectedCategoryId, commentsReloadKey]);

    useEffect(() => {
        let active = true;
        setIsUsersLoading(true);

        Promise.all([getCommentPermissionUsers(), getCategories()])
            .then(([loadedUsers, loadedCategories]) => {
                if (!active) return;
                setUsers(loadedUsers);
                setCategories(loadedCategories);
            })
            .catch((requestError) => {
                if (active) setError(readableApiError(requestError));
            })
            .finally(() => {
                if (active) setIsUsersLoading(false);
            });

        return () => { active = false; };
    }, [supportReloadKey]);

    const removeComment = async (comment: ProductComment) => {
        if (!window.confirm(t("adminComments.deleteConfirm", { author: comment.author_name, product: comment.product_name }))) return;
        setBusyId(comment.id);
        setError("");
        setNotice("");
        try {
            await deleteProductComment(comment.id);
            setComments((current) => current
                .filter((item) => item.id !== comment.id)
                .map((item) => {
                    if (comment.parent_id === null && item.parent_id === comment.id) {
                        return {
                            ...item,
                            parent_id: null,
                            reply_to_id: null,
                            reply_to_author_name: "",
                            reply_to_text: "",
                        };
                    }
                    return item.reply_to_id === comment.id
                        ? { ...item, reply_to_id: null, reply_to_author_name: "", reply_to_text: "" }
                        : item;
                }));
            setNotice(t("adminComments.deleted"));
        } catch (requestError) {
            setError(readableApiError(requestError));
        } finally {
            setBusyId(null);
        }
    };

    const toggleUserPermission = async (user: CommentPermissionUser) => {
        setBusyId(user.id);
        setError("");
        setNotice("");
        try {
            const updated = await updateCommentPermission(user.id, !user.can_comment);
            setUsers((current) => current.map((item) => item.id === updated.id ? updated : item));
            setNotice(updated.can_comment
                ? t("adminComments.allowedAgain", { name: updated.display_name })
                : t("adminComments.blockedNow", { name: updated.display_name }));
        } catch (requestError) {
            setError(readableApiError(requestError));
        } finally {
            setBusyId(null);
        }
    };

    const toggleCommentAuthorPermission = async (comment: ProductComment) => {
        setBusyCommentPermissionUserId(comment.author_id);
        setError("");
        setNotice("");
        try {
            const updated = await updateCommentPermission(comment.author_id, !comment.author_can_comment);
            setComments((current) => current.map((item) => item.author_id === updated.id
                ? { ...item, author_can_comment: updated.can_comment }
                : item));
            setUsers((current) => current.map((item) => item.id === updated.id
                ? updated
                : item));
            setNotice(updated.can_comment
                ? t("adminComments.allowedAgain", { name: updated.display_name })
                : t("adminComments.blockedNow", { name: updated.display_name }));
        } catch (requestError) {
            setError(readableApiError(requestError));
        } finally {
            setBusyCommentPermissionUserId(null);
        }
    };

    const refreshLists = useCallback(() => {
        setCommentsReloadKey((current) => current + 1);
        setSupportReloadKey((current) => current + 1);
    }, []);

    return (
        <section className="admin-comment-management">
            <div className="admin-page-heading">
                <div>
                    <span className="admin-kicker">{t("adminComments.kicker")}</span>
                    <h1>{t("adminComments.title")}<span>.</span></h1>
                    <p>{t("adminComments.description")}</p>
                </div>
                <button
                    type="button"
                    className="admin-button admin-button--quiet"
                    onClick={refreshLists}
                    disabled={isCommentsLoading || isUsersLoading}
                >
                    {t("adminComments.refresh")}
                </button>
            </div>

            {error && <div className="admin-alert" role="alert">{error}</div>}
            {notice && <p className="admin-comment-notice" role="status">{notice}</p>}

            <section className="admin-comment-panel admin-comment-publications-panel">
                <div className="admin-comment-panel-heading">
                    <div>
                        <span className="admin-kicker">{t("adminComments.publications")}</span>
                        <h2>{t("adminComments.title")} <small>{isCommentsLoading ? "…" : comments.length}</small></h2>
                    </div>
                    <div className="admin-comment-filter">
                        <span className="admin-comment-filter-label" id="admin-comment-filter-label">{t("adminComments.filter")}</span>
                        <DropdownSelect
                            ariaLabelledBy="admin-comment-filter-label"
                            options={[
                                { value: null, label: t("common.allCategories") },
                                ...categories.map((category) => ({
                                    value: category.id,
                                    label: getCategoryPath(category.id, categories, i18n.resolvedLanguage, t("catalog.categoryNotFound")),
                                })),
                            ]}
                            value={selectedCategoryId}
                            onChange={(value) => setSelectedCategoryId(value === null ? null : Number(value))}
                            showEmptyMessage={categories.length === 0}
                            emptyMessage={t("adminComments.emptyCategories")}
                        />
                    </div>
                </div>
                <div className="admin-comment-results" aria-live="polite" aria-busy={isCommentsLoading}>
                    {isCommentsLoading ? <p className="admin-comment-empty">{t("adminComments.loading")}</p> : comments.length === 0 ? (
                        <p className="admin-comment-empty">
                            {selectedCategoryId === null
                                ? t("adminComments.empty")
                                : t("adminComments.emptyInCategory")}
                        </p>
                    ) : (
                        <div className="admin-comment-list">
                            {comments.map((comment) => (
                                <article className="admin-comment-row" key={comment.id}>
                                    <UserAvatar background={comment.author_avatar_background} letter={comment.author_avatar_letter} size="medium" />
                                    <div className="admin-comment-row-body">
                                        <div className="admin-comment-row-meta">
                                            <strong>{comment.author_name}</strong>
                                            <span>{comment.product_name}</span>
                                            <time dateTime={comment.created_at}>{new Date(comment.created_at).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" })}</time>
                                        </div>
                                        <p>{comment.text}</p>
                                    </div>
                                    <div className="admin-comment-row-actions">
                                        {comment.author_role === "user" && (
                                            <button
                                                type="button"
                                                className={`admin-comment-permission-button ${comment.author_can_comment ? "is-block" : "is-allow"}`}
                                                onClick={() => void toggleCommentAuthorPermission(comment)}
                                                disabled={busyCommentPermissionUserId !== null}
                                                aria-label={comment.author_can_comment
                                                    ? t("adminComments.blockCommentAuthor", { name: comment.author_name })
                                                    : t("adminComments.unblockCommentAuthor", { name: comment.author_name })}
                                            >
                                                {busyCommentPermissionUserId === comment.author_id
                                                    ? t("adminComments.saving")
                                                    : comment.author_can_comment ? t("adminComments.block") : t("adminComments.allow")}
                                            </button>
                                        )}
                                        <button type="button" className="admin-comment-delete" onClick={() => void removeComment(comment)} disabled={busyId === comment.id} aria-label={t("adminComments.deleteComment")}>
                                            {busyId === comment.id ? "…" : t("adminComments.delete")}
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            <section className="admin-comment-panel admin-comment-users-panel">
                <div className="admin-comment-panel-heading">
                    <div><span className="admin-kicker">{t("adminComments.access")}</span><h2>{t("adminComments.users")} <small>{isUsersLoading ? "…" : users.length}</small></h2></div>
                    <p>{t("adminComments.accessDescription")}</p>
                </div>
                {isUsersLoading ? <p className="admin-comment-empty">{t("adminComments.loadingUsers")}</p> : users.length === 0 ? <p className="admin-comment-empty">{t("adminComments.noUsers")}</p> : (
                    <div className="admin-comment-user-list">
                        {users.map((user) => (
                            <article className="admin-comment-user-row" key={user.id}>
                                <div><strong>{user.display_name}</strong><span>@{user.username}</span></div>
                                <span className={`admin-comment-user-status${user.can_comment ? " is-allowed" : " is-blocked"}`}>
                                    {user.can_comment ? t("adminComments.canComment") : t("adminComments.commentingDisabled")}
                                </span>
                                <button
                                    type="button"
                                    className={`admin-comment-permission-button${user.can_comment ? " is-block" : " is-allow"}`}
                                    onClick={() => void toggleUserPermission(user)}
                                    disabled={busyId === user.id}
                                >
                                    {busyId === user.id ? t("adminComments.saving") : user.can_comment ? t("adminComments.block") : t("adminComments.allow")}
                                </button>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </section>
    );
}
