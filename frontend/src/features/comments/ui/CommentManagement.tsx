import { useCallback, useEffect, useRef, useState } from "react";
import type { Category } from "../../../entities/category/model/types";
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
import { UserAvatar } from "../../../shared/ui/UserAvatar";
import "./CommentManagement.css";

function getCategoryPath(category: Category, categories: Category[]): string {
    const names = [category.name];
    const visited = new Set<number>([category.id]);
    let parentId = category.parent;

    while (parentId !== null && !visited.has(parentId)) {
        visited.add(parentId);
        const parent = categories.find((item) => item.id === parentId);
        if (!parent) break;
        names.unshift(parent.name);
        parentId = parent.parent;
    }

    return names.join(" / ");
}

export function CommentManagement() {
    const [comments, setComments] = useState<ProductComment[]>([]);
    const [users, setUsers] = useState<CommentPermissionUser[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [isCommentsLoading, setIsCommentsLoading] = useState(true);
    const [isUsersLoading, setIsUsersLoading] = useState(true);
    const [busyId, setBusyId] = useState<number | null>(null);
    const [commentsReloadKey, setCommentsReloadKey] = useState(0);
    const [supportReloadKey, setSupportReloadKey] = useState(0);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const filterRef = useRef<HTMLDivElement>(null);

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

    useEffect(() => {
        if (!isFilterOpen) return;
        const handlePointerDown = (event: PointerEvent) => {
            if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
                setIsFilterOpen(false);
            }
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setIsFilterOpen(false);
        };
        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isFilterOpen]);

    const selectedCategoryLabel = selectedCategoryId === null
        ? "Усі категорії"
        : categories.find((category) => category.id === selectedCategoryId)
            ? getCategoryPath(categories.find((category) => category.id === selectedCategoryId)!, categories)
            : "Категорію не знайдено";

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
                    <div className="admin-comment-filter" ref={filterRef}>
                        <span className="admin-comment-filter-label">ФІЛЬТР ЗА КАТЕГОРІЄЮ</span>
                        <button
                            type="button"
                            className={`admin-comment-filter-trigger${isFilterOpen ? " is-open" : ""}`}
                            onClick={() => setIsFilterOpen((open) => !open)}
                            aria-haspopup="listbox"
                            aria-expanded={isFilterOpen}
                        >
                            <span>{selectedCategoryLabel}</span>
                            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 6 4.5 4 4.5-4" /></svg>
                        </button>
                        {isFilterOpen && (
                            <div className="admin-comment-filter-menu" role="listbox" aria-label="Фільтр за категорією">
                                <button
                                    type="button"
                                    role="option"
                                    aria-selected={selectedCategoryId === null}
                                    className={`admin-comment-filter-option${selectedCategoryId === null ? " is-selected" : ""}`}
                                    onClick={() => { setSelectedCategoryId(null); setIsFilterOpen(false); }}
                                >
                                    <span>Усі категорії</span>
                                    {selectedCategoryId === null && <span className="admin-comment-filter-check" aria-hidden="true">✓</span>}
                                </button>
                                {categories.map((category) => (
                                    <button
                                        type="button"
                                        role="option"
                                        aria-selected={selectedCategoryId === category.id}
                                        className={`admin-comment-filter-option${selectedCategoryId === category.id ? " is-selected" : ""}`}
                                        key={category.id}
                                        onClick={() => { setSelectedCategoryId(category.id); setIsFilterOpen(false); }}
                                    >
                                        <span>{getCategoryPath(category, categories)}</span>
                                        {selectedCategoryId === category.id && <span className="admin-comment-filter-check" aria-hidden="true">✓</span>}
                                    </button>
                                ))}
                                {categories.length === 0 && <p className="admin-comment-filter-empty">Категорій поки немає.</p>}
                            </div>
                        )}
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
