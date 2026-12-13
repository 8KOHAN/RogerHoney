import { useCallback, useEffect, useState } from "react";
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
    const [comments, setComments] = useState<ProductComment[]>([]);
    const [users, setUsers] = useState<CommentPermissionUser[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
    const [isCommentsLoading, setIsCommentsLoading] = useState(true);
    const [isUsersLoading, setIsUsersLoading] = useState(true);
    const [busyId, setBusyId] = useState<number | null>(null);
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
        if (!window.confirm(`Видалити коментар користувача «${comment.author_name}» до товару «${comment.product_name}»?`)) return;
        setBusyId(comment.id);
        setError("");
        setNotice("");
        try {
            await deleteProductComment(comment.id);
            setComments((current) => current.filter((item) => item.id !== comment.id));
            setNotice("Коментар видалено.");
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
                ? `Користувачу «${updated.display_name}» знову дозволено коментувати.`
                : `Користувачу «${updated.display_name}» вимкнено можливість коментувати.`);
        } catch (requestError) {
            setError(readableApiError(requestError));
        } finally {
            setBusyId(null);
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
                    <span className="admin-kicker">СПІЛЬНОТА / МОДЕРАЦІЯ</span>
                    <h1>Коментарі<span>.</span></h1>
                    <p>Керуйте відгуками під товарами та правами користувачів на коментування.</p>
                </div>
                <button
                    type="button"
                    className="admin-button admin-button--quiet"
                    onClick={refreshLists}
                    disabled={isCommentsLoading || isUsersLoading}
                >
                    Оновити список
                </button>
            </div>

            {error && <div className="admin-alert" role="alert">{error}</div>}
            {notice && <p className="admin-comment-notice" role="status">{notice}</p>}

            <section className="admin-comment-panel admin-comment-publications-panel">
                <div className="admin-comment-panel-heading">
                    <div>
                        <span className="admin-kicker">ПУБЛІКАЦІЇ</span>
                        <h2>Коментарі <small>{isCommentsLoading ? "…" : comments.length}</small></h2>
                    </div>
                    <div className="admin-comment-filter">
                        <span className="admin-comment-filter-label" id="admin-comment-filter-label">ФІЛЬТР ЗА КАТЕГОРІЄЮ</span>
                        <DropdownSelect
                            className="admin-comment-filter-select"
                            ariaLabelledBy="admin-comment-filter-label"
                            options={[
                                { value: null, label: "Усі категорії" },
                                ...categories.map((category) => ({
                                    value: category.id,
                                    label: getCategoryPath(category.id, categories),
                                })),
                            ]}
                            value={selectedCategoryId}
                            onChange={setSelectedCategoryId}
                            showEmptyMessage={categories.length === 0}
                            emptyMessage="Категорій поки немає."
                        />
                    </div>
                </div>
                <div className="admin-comment-results" aria-live="polite" aria-busy={isCommentsLoading}>
                    {isCommentsLoading ? <p className="admin-comment-empty">Завантажуємо коментарі…</p> : comments.length === 0 ? (
                        <p className="admin-comment-empty">
                            {selectedCategoryId === null
                                ? "Коментарів поки немає."
                                : "У цій категорії коментарів поки немає."}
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
                                            <time dateTime={comment.created_at}>{new Date(comment.created_at).toLocaleString("uk-UA", { dateStyle: "medium", timeStyle: "short" })}</time>
                                        </div>
                                        <p>{comment.text}</p>
                                    </div>
                                    <button type="button" className="admin-comment-delete" onClick={() => void removeComment(comment)} disabled={busyId === comment.id} aria-label="Видалити коментар">
                                        {busyId === comment.id ? "…" : "Видалити"}
                                    </button>
                                </article>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            <section className="admin-comment-panel admin-comment-users-panel">
                <div className="admin-comment-panel-heading">
                    <div><span className="admin-kicker">ПРАВА ДОСТУПУ</span><h2>Користувачі <small>{isUsersLoading ? "…" : users.length}</small></h2></div>
                    <p>Заблоковані користувачі можуть читати коментарі, але не можуть додавати нові.</p>
                </div>
                {isUsersLoading ? <p className="admin-comment-empty">Завантажуємо користувачів…</p> : users.length === 0 ? <p className="admin-comment-empty">Зареєстрованих користувачів поки немає.</p> : (
                    <div className="admin-comment-user-list">
                        {users.map((user) => (
                            <article className="admin-comment-user-row" key={user.id}>
                                <div><strong>{user.display_name}</strong><span>@{user.username}</span></div>
                                <span className={`admin-comment-user-status${user.can_comment ? " is-allowed" : " is-blocked"}`}>
                                    {user.can_comment ? "Може коментувати" : "Коментування вимкнено"}
                                </span>
                                <button
                                    type="button"
                                    className={`admin-comment-permission-button${user.can_comment ? " is-block" : " is-allow"}`}
                                    onClick={() => void toggleUserPermission(user)}
                                    disabled={busyId === user.id}
                                >
                                    {busyId === user.id ? "Зберігаємо…" : user.can_comment ? "Заблокувати" : "Дозволити"}
                                </button>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </section>
    );
}
