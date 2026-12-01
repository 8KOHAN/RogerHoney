import { ArrowIcon } from "../../../shared/ui/ArrowIcon";
import "../../../shared/ui/EmptyState.css";
import "./ProductDetailPage.css";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Product, ProductComment, ProductImage, ProductVariant } from "../../../entities/product/model/types";
import { getProduct } from "../../../entities/product/api/productsApi";
import { formatPrice } from "../../../entities/product/lib/formatPrice";
import { readableApiError } from "../../../shared/api/client";
import { useAuth } from "../../../features/auth/model/AuthProvider";
import {
  createProductComment,
  deleteProductComment,
  getProductComments,
  updateProductComment,
} from "../../../features/comments/api/commentsApi";
import { UserAvatar } from "../../../shared/ui/UserAvatar";
import type { FormEvent } from "react";

function formatAmount(value: string): string {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return value;
  return new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 3 }).format(amount);
}

function getGallery(product: Product): ProductImage[] {
  const images = (product.images ?? []).filter((image) => image.image_url);
  if (images.length) return [...images].sort((left, right) => left.sort_order - right.sort_order);
  return product.image_url
    ? [{ id: null, image_url: product.image_url, sort_order: 0, is_primary: true }]
    : [];
}

function getAvailableVariants(product: Product): ProductVariant[] {
  return [...(product.variants ?? [])]
    .sort((left, right) => left.sort_order - right.sort_order);
}

export function ProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const { user } = useAuth();
  const [comments, setComments] = useState<ProductComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [commentError, setCommentError] = useState("");
  const [isSendingComment, setIsSendingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [busyCommentId, setBusyCommentId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setProduct(null);
    setError("");
    if (!id || !/^\d+$/.test(id)) {
      setError("Товар не знайдено.");
      return () => { active = false; };
    }
    getProduct(Number(id))
      .then((value) => {
        if (!active) return;
        setProduct(value);
        const firstVariant = getAvailableVariants(value)[0];
        const images = getGallery(value);
        const primaryImageIndex = images.findIndex((image) => image.is_primary);
        setSelectedVariantId(firstVariant?.id ?? null);
        setQuantity(1);
        setActiveImageIndex(primaryImageIndex >= 0 ? primaryImageIndex : 0);
      })
      .catch((requestError: unknown) => {
        if (active) setError(readableApiError(requestError));
      });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!product?.id) return;
    let active = true;
    setComments([]);
    setCommentError("");
    setEditingCommentId(null);
    setEditingCommentText("");
    setCommentsLoading(true);
    getProductComments(product.id)
      .then((loaded) => { if (active) setComments(loaded); })
      .catch((requestError: unknown) => { if (active) setCommentError(readableApiError(requestError)); })
      .finally(() => { if (active) setCommentsLoading(false); });
    return () => { active = false; };
  }, [product?.id]);

  const submitComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!product || !commentText.trim()) return;
    setCommentError("");
    setIsSendingComment(true);
    try {
      const created = await createProductComment(product.id, commentText.trim());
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
    if (!window.confirm("Видалити цей коментар? Цю дію неможливо скасувати.")) return;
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

  const gallery = useMemo(() => product ? getGallery(product) : [], [product]);
  const availableVariants = useMemo(() => product ? getAvailableVariants(product) : [], [product]);
  const selectedVariant = availableVariants.find((variant) => variant.id === selectedVariantId) ?? availableVariants[0];
  const unitPrice = Number(selectedVariant?.price ?? product?.price ?? 0);
  const totalPrice = unitPrice * quantity;

  const moveGallery = (direction: -1 | 1) => {
    if (gallery.length < 2) return;
    setActiveImageIndex((current) => (current + direction + gallery.length) % gallery.length);
  };

  return (
    <section className="product-detail-page">
      <div className="wrap product-detail-wrap">
        <div className="product-detail-topbar">
          <Link className="product-detail-back" to="/products/">
            <ArrowIcon direction="left" size={15} />
            <span>До каталогу</span>
          </Link>
          <span className="product-detail-topline-note">ROGER HONEY <i /> КАТАЛОГ ПРОДУКЦІЇ</span>
        </div>

        {error && <div className="empty-state" role="alert">{error}</div>}
        {!product && !error && <p className="empty-state" role="status">Завантажуємо інформацію про товар...</p>}

        {product && (
          <>
            <header className="product-detail-heading">
              <span className="product-detail-category"><i />{(product.category_names ?? []).join(" · ") || product.category_name}</span>
              <h1>{product.name}</h1>
            </header>

            <div className="product-detail-layout">
              <div className="product-detail-gallery">
                <div className="product-detail-image">
                  {gallery[activeImageIndex]?.image_url ? (
                    <img src={gallery[activeImageIndex].image_url} alt={`${product.name} — фото ${activeImageIndex + 1}`} />
                  ) : (
                    <div className="product-detail-placeholder" role="img" aria-label={product.name} />
                  )}
                  {gallery.length > 1 && (
                    <div className="product-detail-image-arrows" aria-label="Перемикання фотографій">
                      <button
                        type="button"
                        onClick={() => moveGallery(-1)}
                        aria-label="Попереднє фото"
                      >
                        <ArrowIcon direction="left" size={20} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveGallery(1)}
                        aria-label="Наступне фото"
                      >
                        <ArrowIcon direction="right" size={20} />
                      </button>
                    </div>
                  )}
                  <span className="product-detail-image-caption">ROGER HONEY <i /> З ПАСІКИ З ТУРБОТОЮ</span>
                  {gallery.length > 1 && (
                    <span className="product-detail-image-count">
                      {String(activeImageIndex + 1).padStart(2, "0")} <i /> {String(gallery.length).padStart(2, "0")}
                    </span>
                  )}
                </div>
                {gallery.length > 1 && (
                  <div className="product-detail-thumbnails" aria-label="Фотографії товару">
                    {gallery.map((image, index) => (
                      <button
                        type="button"
                        key={image.id ?? `${image.image_url}-${index}`}
                        className={index === activeImageIndex ? "is-active" : ""}
                        onClick={() => setActiveImageIndex(index)}
                        aria-label={`Показати фото ${index + 1}`}
                        aria-pressed={index === activeImageIndex}
                      >
                        <img src={image.image_url} alt="" loading="lazy" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <aside className="product-purchase-panel" aria-label="Вибір фасування та замовлення">
                <div className="product-purchase-heading">
                  <span className="product-purchase-kicker">ВАШ ВИБІР</span>
                  <h2>Оберіть фасування</h2>
                  <p>Виберіть зручний об’єм — вартість оновиться автоматично.</p>
                </div>

                {availableVariants.length > 0 ? (
                  <div className="product-detail-variant-options">
                    {availableVariants.map((variant) => (
                      <button
                        type="button"
                        key={variant.id}
                        className={variant.id === selectedVariant?.id ? "is-selected" : ""}
                        onClick={() => setSelectedVariantId(variant.id)}
                        aria-pressed={variant.id === selectedVariant?.id}
                      >
                        <span className="product-variant-radio" aria-hidden="true" />
                        <span className="product-variant-details">
                          <span>{formatAmount(variant.amount)} {variant.unit}</span>
                          <strong>{formatPrice(variant.price)}</strong>
                        </span>
                        {variant.id === selectedVariant?.id && <span className="product-variant-selected">Обрано</span>}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="product-detail-single-price">
                    <span>Ціна товару</span>
                    <strong>{formatPrice(product.price)}</strong>
                  </div>
                )}

                <div className="product-purchase-divider" />
                <div className="product-detail-quantity">
                  <div>
                    <strong>Кількість</strong>
                    <span>Скільки одиниць додати</span>
                  </div>
                  <div className="product-detail-quantity-stepper" aria-label="Кількість товару">
                    <button type="button" onClick={() => setQuantity((current) => Math.max(1, current - 1))} disabled={quantity <= 1} aria-label="Зменшити кількість">−</button>
                    <output aria-live="polite">{quantity}</output>
                    <button type="button" onClick={() => setQuantity((current) => current + 1)} aria-label="Збільшити кількість">+</button>
                  </div>
                </div>

                <div className="product-detail-total" aria-live="polite">
                  <span>{quantity > 1 ? `Разом за ${quantity} шт.` : "Вартість"}</span>
                  <strong>{formatPrice(totalPrice)}</strong>
                </div>
                <Link className="button button-honey product-detail-contact" to="/contacts/">
                  Уточнити та замовити <span><ArrowIcon direction="up-right" /></span>
                </Link>
                <p className="product-detail-note">Наявність та умови придбання залежать від сезону. Уточнюйте актуальну інформацію перед замовленням.</p>
              </aside>
            </div>

            {product.description.trim() && (
              <section className="product-description-section" aria-labelledby="product-description-title">
                <div className="product-description-heading">
                  <span>ДЕТАЛІ ПРО ТОВАР</span>
                  <h2 id="product-description-title">Про продукт</h2>
                </div>
                <div className="product-description-content">
                  {product.description.split(/\n{2,}/).map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </section>
            )}

            <section className="product-comments-section" aria-labelledby="product-comments-title">
              <div className="product-comments-heading">
                <div>
                  <span>ДУМКА ПОКУПЦІВ</span>
                  <h2 id="product-comments-title">Коментарі <small>{comments.length}</small></h2>
                </div>
                <p>Поділіться враженнями про цей товар або поставте запитання.</p>
              </div>

              <form className="product-comment-form" onSubmit={(event) => void submitComment(event)}>
                <UserAvatar background={user?.avatar_background} letter={user?.avatar_letter} size="medium" />
                <div className="product-comment-compose">
                  <textarea
                    value={commentText}
                    onChange={(event) => setCommentText(event.target.value)}
                    rows={3}
                    maxLength={2000}
                    minLength={2}
                    placeholder="Напишіть коментар до товару…"
                    aria-label="Ваш коментар"
                    disabled={!user?.can_comment || isSendingComment}
                  />
                  <div className="product-comment-compose-bottom">
                    <span>{commentText.length}/2000</span>
                    <button type="submit" disabled={!user?.can_comment || isSendingComment || commentText.trim().length < 2}>
                      {isSendingComment ? "Публікуємо…" : "Опублікувати"}
                    </button>
                  </div>
                </div>
              </form>
              {!user?.can_comment && (
                <p className="product-comments-locked" role="status">Для вашого облікового запису тимчасово вимкнено можливість залишати коментарі.</p>
              )}
              {commentError && <p className="product-comments-error" role="alert">{commentError}</p>}

              <div className="product-comments-list">
                {commentsLoading && <p className="product-comments-empty">Завантажуємо коментарі…</p>}
                {!commentsLoading && comments.length === 0 && (
                  <p className="product-comments-empty">Поки що немає коментарів. Будьте першими, хто поділиться враженнями.</p>
                )}
                {comments.map((comment) => (
                  <article className="product-comment-item" key={comment.id}>
                    <UserAvatar background={comment.author_avatar_background} letter={comment.author_avatar_letter} size="medium" />
                    <div className="product-comment-body">
                      <div className="product-comment-meta">
                        <strong>{comment.author_name}</strong>
                        <time dateTime={comment.created_at}>{new Date(comment.created_at).toLocaleDateString("uk-UA", { day: "numeric", month: "long", year: "numeric" })}</time>
                      </div>
                      {editingCommentId === comment.id ? (
                        <form className="product-comment-edit-form" onSubmit={(event) => void saveEditedComment(event)}>
                          <textarea
                            value={editingCommentText}
                            onChange={(event) => setEditingCommentText(event.target.value)}
                            rows={3}
                            maxLength={2000}
                            minLength={2}
                            aria-label="Редагувати коментар"
                            disabled={busyCommentId === comment.id}
                          />
                          <div className="product-comment-actions">
                            <button type="button" className="is-quiet" onClick={cancelEditComment} disabled={busyCommentId === comment.id}>Скасувати</button>
                            <button type="submit" disabled={busyCommentId === comment.id || editingCommentText.trim().length < 2}>
                              {busyCommentId === comment.id ? "Зберігаємо…" : "Зберегти"}
                            </button>
                          </div>
                        </form>
                      ) : (
                        <p>{comment.text}</p>
                      )}
                      {canManageComment(comment) && editingCommentId !== comment.id && (
                        <div className="product-comment-actions">
                          <button type="button" className="is-quiet" onClick={() => beginEditComment(comment)} disabled={busyCommentId === comment.id}>Редагувати</button>
                          <button type="button" className="is-danger" onClick={() => void removeComment(comment)} disabled={busyCommentId === comment.id}>
                            {busyCommentId === comment.id ? "Видаляємо…" : "Видалити"}
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </section>
  );
}
