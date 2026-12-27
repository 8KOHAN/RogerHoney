import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getProducts } from "../../../entities/product/api/productsApi";
import type { Product } from "../../../entities/product/model/types";
import { getLocalizedProduct } from "../../../entities/product/lib/getLocalizedProduct";
import { formatPrice } from "../../../entities/product/lib/formatPrice";
import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import "./HomeProductCarousel.css";

const MAX_FEATURED_PRODUCTS = 8;

export function HomeProductCarousel() {
  const { t, i18n } = useTranslation();
  const trackRef = useRef<HTMLDivElement>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [canScrollPrevious, setCanScrollPrevious] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isSettling, setIsSettling] = useState(false);
  const dragRef = useRef<{ pointerId: number; startX: number; startScrollLeft: number; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const settleAnimationRef = useRef<number | null>(null);

  const finishSettling = useCallback(() => {
    if (settleAnimationRef.current !== null) {
      window.cancelAnimationFrame(settleAnimationRef.current);
      settleAnimationRef.current = null;
    }

    trackRef.current?.classList.remove("home-featured-track--settling");
    setIsSettling(false);
  }, []);

  // Animate the final alignment ourselves while CSS scroll snapping is disabled.
  // Native snap can otherwise jump the track as soon as the mouse is released.
  const animateToScrollPosition = useCallback((targetScrollLeft: number) => {
    const track = trackRef.current;
    if (!track) return;

    if (settleAnimationRef.current !== null) {
      window.cancelAnimationFrame(settleAnimationRef.current);
      settleAnimationRef.current = null;
    }

    track.classList.remove("home-featured-track--dragging");
    track.classList.add("home-featured-track--settling");
    setIsDragging(false);
    setIsSettling(true);

    const startScrollLeft = track.scrollLeft;
    const distance = targetScrollLeft - startScrollLeft;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion || Math.abs(distance) < 1) {
      track.scrollLeft = targetScrollLeft;
      finishSettling();
      return;
    }

    const duration = 320;
    let startTime: number | null = null;

    const animate = (now: number) => {
      if (trackRef.current !== track) {
        settleAnimationRef.current = null;
        return;
      }

      if (startTime === null) startTime = now;
      const progress = Math.min(1, (now - startTime) / duration);
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      track.scrollLeft = startScrollLeft + distance * easedProgress;

      if (progress < 1) {
        settleAnimationRef.current = window.requestAnimationFrame(animate);
        return;
      }

      track.scrollLeft = targetScrollLeft;
      settleAnimationRef.current = null;
      finishSettling();
    };

    settleAnimationRef.current = window.requestAnimationFrame(animate);
  }, [finishSettling]);

  useEffect(() => () => {
    if (settleAnimationRef.current !== null) {
      window.cancelAnimationFrame(settleAnimationRef.current);
    }
  }, []);

  const featuredProducts = products.slice(0, MAX_FEATURED_PRODUCTS);

  useEffect(() => {
    let isActive = true;

    getProducts()
      .then((loadedProducts) => {
        if (!isActive) return;
        setProducts(loadedProducts);
      })
      .catch(() => {
        if (isActive) setLoadFailed(true);
      })
      .finally(() => {
        if (isActive) setLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, []);

  const updateScrollState = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const maxScrollLeft = Math.max(0, track.scrollWidth - track.clientWidth);
    setCanScrollPrevious(track.scrollLeft > 4);
    setCanScrollNext(maxScrollLeft - track.scrollLeft > 4);

    const firstCard = track.querySelector<HTMLElement>("[data-carousel-card]");
    if (firstCard) {
      const styles = window.getComputedStyle(track);
      const gap = Number.parseFloat(styles.columnGap || styles.gap) || 0;
      const step = firstCard.getBoundingClientRect().width + gap;
      if (step > 0) setActiveIndex(Math.min(featuredProducts.length - 1, Math.round(track.scrollLeft / step)));
    }
  }, [featuredProducts.length]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || loading || featuredProducts.length === 0) return;

    updateScrollState();
    const resizeObserver = new ResizeObserver(updateScrollState);
    resizeObserver.observe(track);
    return () => resizeObserver.disconnect();
  }, [featuredProducts.length, loading, updateScrollState]);

  const scroll = (direction: -1 | 1) => {
    const track = trackRef.current;
    const firstCard = track?.querySelector<HTMLElement>("[data-carousel-card]");
    if (!track || !firstCard) return;

    const styles = window.getComputedStyle(track);
    const gap = Number.parseFloat(styles.columnGap || styles.gap) || 0;
    const distance = firstCard.getBoundingClientRect().width + gap;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    track.scrollBy({ left: direction * distance, behavior: reduceMotion ? "auto" : "smooth" });
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;

    const track = event.currentTarget;

    // Cancel an in-progress settle without briefly re-enabling native scroll snap.
    if (settleAnimationRef.current !== null) {
      window.cancelAnimationFrame(settleAnimationRef.current);
      settleAnimationRef.current = null;
    }
    track.classList.remove("home-featured-track--settling");
    track.classList.add("home-featured-track--dragging");
    setIsSettling(false);

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: track.scrollLeft,
      moved: false,
    };
    suppressClickRef.current = false;
    // Capture the pointer on the card itself when dragging starts on a link.
    // Capturing it on the track retargets the subsequent click to the track,
    // preventing React Router's Link from navigating after a normal click.
    const captureTarget = (event.target as HTMLElement).closest<HTMLElement>("[data-carousel-card]") ?? track;
    captureTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const distance = event.clientX - drag.startX;
    if (Math.abs(distance) > 4) drag.moved = true;
    if (!drag.moved) return;

    event.preventDefault();
    event.currentTarget.scrollLeft = drag.startScrollLeft - distance;
  };

  const finishDragging = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const track = event.currentTarget;
    suppressClickRef.current = drag.moved;
    dragRef.current = null;

    if (drag.moved) {
      const cards = Array.from(track.querySelectorAll<HTMLElement>("[data-carousel-card]"));
      const trackRect = track.getBoundingClientRect();
      const styles = window.getComputedStyle(track);
      const snapportLeft = trackRect.left + track.clientLeft + (Number.parseFloat(styles.scrollPaddingLeft) || 0);
      const maxScrollLeft = Math.max(0, track.scrollWidth - track.clientWidth);
      const currentScrollLeft = track.scrollLeft;

      const candidatePositions = cards.map((card) => Math.max(
        0,
        Math.min(
          maxScrollLeft,
          currentScrollLeft + card.getBoundingClientRect().left - snapportLeft,
        ),
      ));

      // Start with a real card position, not currentScrollLeft; using the latter
      // as the reducer seed made every candidate lose and disabled the animation.
      if (candidatePositions.length > 0) {
        const targetScrollLeft = candidatePositions.slice(1).reduce(
          (bestTarget, candidate) => (
            Math.abs(candidate - currentScrollLeft) < Math.abs(bestTarget - currentScrollLeft)
              ? candidate
              : bestTarget
          ),
          candidatePositions[0],
        );
        animateToScrollPosition(targetScrollLeft);
      } else {
        track.classList.remove("home-featured-track--dragging");
        setIsDragging(false);
      }
    } else {
      track.classList.remove("home-featured-track--dragging");
      setIsDragging(false);
    }

    // Clear the flag after the browser has had a chance to dispatch the click event.
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);
  };

  const handleClickCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!suppressClickRef.current) return;

    event.preventDefault();
    event.stopPropagation();
    suppressClickRef.current = false;
  };

  return (
    <section className="home-featured-section section-space" id="products-preview">
      <div className="wrap">
        <div className="home-featured-heading reveal">
          <div className="home-featured-heading-main">
            <div className="section-label"><span>01</span> / {t("home.featuredLabel")}</div>
            <h2>{t("home.featuredTitleStart")}<br /><em>{t("home.featuredTitleEmphasis")}</em></h2>
          </div>
          <div className="home-featured-heading-side">
            <p>{t("home.featuredBody")}</p>
            {!loading && featuredProducts.length > 1 && (
              <div className="home-featured-controls" aria-label={t("home.carouselControlsLabel")}>
                <button
                  type="button"
                  className="home-featured-arrow"
                  onClick={() => scroll(-1)}
                  disabled={!canScrollPrevious}
                  aria-label={t("home.carouselPrevious")}
                >
                  <ArrowIcon direction="left" />
                </button>
                <button
                  type="button"
                  className="home-featured-arrow"
                  onClick={() => scroll(1)}
                  disabled={!canScrollNext}
                  aria-label={t("home.carouselNext")}
                >
                  <ArrowIcon direction="right" />
                </button>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="home-featured-track home-featured-track--loading" aria-busy="true" aria-label={t("common.loadingProducts")}>
            {Array.from({ length: 3 }, (_, index) => (
              <div className="home-featured-skeleton" key={index} aria-hidden="true">
                <span className="home-featured-skeleton-media" />
                <span className="home-featured-skeleton-line home-featured-skeleton-line--title" />
                <span className="home-featured-skeleton-line" />
                <span className="home-featured-skeleton-line home-featured-skeleton-line--short" />
              </div>
            ))}
          </div>
        ) : featuredProducts.length > 0 ? (
          <div className="home-featured-carousel">
            <div
              ref={trackRef}
              onScroll={updateScrollState}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishDragging}
              onPointerCancel={finishDragging}
              onLostPointerCapture={finishDragging}
              onClickCapture={handleClickCapture}
              onDragStart={(event) => event.preventDefault()}
              className={`home-featured-track${isDragging ? " home-featured-track--dragging" : ""}${isSettling ? " home-featured-track--settling" : ""}`}
              role="region"
              aria-label={t("home.carouselListLabel")}
              aria-roledescription={t("home.carouselRoleDescription")}
              tabIndex={0}
            >
              {featuredProducts.map((product, index) => {
                const localizedProduct = getLocalizedProduct(product, i18n.resolvedLanguage);
                const hasPriceRange = (product.variants ?? []).length > 1;

                return (
                  <Link
                    className="home-featured-card"
                    to="/products/"
                    key={product.id}
                    data-carousel-card
                    aria-label={t("home.carouselProductAria", { name: localizedProduct.name })}
                    title={t("home.carouselProductAria", { name: localizedProduct.name })}
                  >
                    <div className="home-featured-card-media">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={localizedProduct.name}
                          loading={index < 3 ? "eager" : "lazy"}
                          decoding="async"
                        />
                      ) : (
                        <div className="home-featured-card-placeholder" aria-hidden="true">
                          <span>RH</span>
                        </div>
                      )}
                      <span className="home-featured-card-index">{String(index + 1).padStart(2, "0")}</span>
                      <span className="home-featured-card-image-shade" />
                    </div>
                    <div className="home-featured-card-content">
                      <h3>{localizedProduct.name}</h3>
                      <p>{localizedProduct.description || t("common.noDescription")}</p>
                      <div className="home-featured-card-footer">
                        <strong>
                          {hasPriceRange
                            ? t("common.priceFrom", { price: formatPrice(product.price, i18n.resolvedLanguage) })
                            : formatPrice(product.price, i18n.resolvedLanguage)}
                        </strong>
                        <span className="home-featured-card-action">
                          {t("home.carouselCardAction")}
                          <span aria-hidden="true"><ArrowIcon direction="up-right" /></span>
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
            {featuredProducts.length > 1 && (
              <div className="home-featured-progress" aria-hidden="true">
                <span className="home-featured-progress-track"><span style={{ width: `${((activeIndex + 1) / featuredProducts.length) * 100}%` }} /></span>
                <span className="home-featured-progress-count">
                  {String(activeIndex + 1).padStart(2, "0")} <span>/</span> {String(featuredProducts.length).padStart(2, "0")}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="home-featured-empty">
            <span className="home-featured-empty-mark"><ArrowIcon direction="up-right" /></span>
            <p>{t(loadFailed ? "home.carouselLoadError" : "home.carouselEmpty")}</p>
            <Link to="/products/" className="button button-honey">
              {t("common.viewCatalog")} <span><ArrowIcon direction="up-right" /></span>
            </Link>
          </div>
        )}

        {featuredProducts.length > 0 && !loading && (
          <div className="home-featured-bottom">
            <p>{t("home.seasonNote")}</p>
            <Link to="/products/" className="button button-honey">
              {t("home.carouselViewAll")} <span><ArrowIcon direction="up-right" /></span>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
