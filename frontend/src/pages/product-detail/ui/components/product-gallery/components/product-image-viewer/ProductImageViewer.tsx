import { useRef } from "react";
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import type { ProductImage } from "../../../../../../../entities/product/model/types";
import { ArrowIcon } from "../../../../../../../shared/ui/icons/ArrowIcon";
import { useProductImageViewer } from "./useProductImageViewer";
import "./ProductImageViewer.css";

type ProductImageViewerProps = {
    images: ProductImage[];
    activeIndex: number;
    productName: string;
    onActiveIndexChange: (index: number) => void;
    onClose: () => void;
};

type TapPoint = {
    x: number;
    y: number;
    time: number;
};

const DOUBLE_TAP_DELAY = 350;
const DOUBLE_TAP_DISTANCE = 28;

function isPointInsideDisplayedImage(
    stage: HTMLDivElement,
    image: HTMLImageElement,
    zoom: number,
    position: { x: number; y: number },
    clientX: number,
    clientY: number,
): boolean {
    if (!image.naturalWidth || !image.naturalHeight) return false;

    const stageRect = stage.getBoundingClientRect();
    const fitScale = Math.min(
        stage.clientWidth / image.naturalWidth,
        stage.clientHeight / image.naturalHeight,
    );
    const displayedWidth = image.naturalWidth * fitScale * zoom;
    const displayedHeight = image.naturalHeight * fitScale * zoom;
    const displayedLeft = stageRect.left + (stage.clientWidth - displayedWidth) / 2 + position.x;
    const displayedTop = stageRect.top + (stage.clientHeight - displayedHeight) / 2 + position.y;

    return (
        clientX >= displayedLeft &&
        clientX <= displayedLeft + displayedWidth &&
        clientY >= displayedTop &&
        clientY <= displayedTop + displayedHeight
    );
}

function CloseIcon() {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none">
            <path d="m6 6 12 12M18 6 6 18" />
        </svg>
    );
}

export function ProductImageViewer({
    images,
    activeIndex,
    productName,
    onActiveIndexChange,
    onClose,
}: ProductImageViewerProps) {
    const { t } = useTranslation();
    const activeImage = images[activeIndex];
    const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
    const didMovePointerRef = useRef(false);
    const lastTapRef = useRef<TapPoint | null>(null);
    const suppressNextClickRef = useRef<TapPoint | null>(null);
    const {
        dialogRef,
        closeButtonRef,
        stageRef,
        imageRef,
        zoom,
        position,
        isDragging,
        moveImage,
        selectImage,
        toggleZoom,
        handlePointerDown,
        handlePointerMove,
        handlePointerEnd,
        handleWheel,
        handleImageLoad,
    } = useProductImageViewer({
        activeIndex,
        imageCount: images.length,
        onActiveIndexChange,
        onClose,
    });

    if (!activeImage) return null;

    const handleStagePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        pointerStartRef.current = { x: event.clientX, y: event.clientY };
        didMovePointerRef.current = false;
        suppressNextClickRef.current = null;
        handlePointerDown(event);
    };

    const handleStagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        const pointerStart = pointerStartRef.current;
        if (
            pointerStart &&
            Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 5
        ) {
            didMovePointerRef.current = true;
        }
        handlePointerMove(event);
    };

    const handleStagePointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
        const didMove = didMovePointerRef.current;
        handlePointerEnd(event);
        pointerStartRef.current = null;

        if (didMove) {
            lastTapRef.current = null;
            return;
        }

        const stage = stageRef.current;
        const image = imageRef.current;
        if (
            !stage ||
            !image ||
            !isPointInsideDisplayedImage(
                stage,
                image,
                zoom,
                position,
                event.clientX,
                event.clientY,
            )
        ) {
            lastTapRef.current = null;
            return;
        }

        const now = Date.now();
        const previousTap = lastTapRef.current;
        const isDoubleTap =
            previousTap !== null &&
            now - previousTap.time <= DOUBLE_TAP_DELAY &&
            Math.hypot(event.clientX - previousTap.x, event.clientY - previousTap.y) <=
                DOUBLE_TAP_DISTANCE;

        if (isDoubleTap) {
            lastTapRef.current = null;
            suppressNextClickRef.current = {
                x: event.clientX,
                y: event.clientY,
                time: now,
            };
            toggleZoom();
            return;
        }

        lastTapRef.current = {
            x: event.clientX,
            y: event.clientY,
            time: now,
        };
    };

    const handleStagePointerCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
        handlePointerEnd(event);
        pointerStartRef.current = null;
        lastTapRef.current = null;
    };

    const handleStageClick = (event: ReactMouseEvent<HTMLDivElement>) => {
        const suppressedTap = suppressNextClickRef.current;
        if (suppressedTap) {
            suppressNextClickRef.current = null;
            const isSuppressedDoubleTapClick =
                Date.now() - suppressedTap.time <= DOUBLE_TAP_DELAY + 150 &&
                Math.hypot(event.clientX - suppressedTap.x, event.clientY - suppressedTap.y) <=
                    DOUBLE_TAP_DISTANCE;
            if (isSuppressedDoubleTapClick) return;
        }

        if (didMovePointerRef.current) {
            didMovePointerRef.current = false;
            return;
        }

        if (event.target !== event.currentTarget) return;

        const stage = stageRef.current;
        const image = imageRef.current;
        if (!stage || !image) {
            onClose();
            return;
        }

        const isInsideImage = isPointInsideDisplayedImage(
            stage,
            image,
            zoom,
            position,
            event.clientX,
            event.clientY,
        );

        if (!isInsideImage) onClose();
    };

    const stageClassName = [
        "product-image-viewer__stage",
        zoom > 1 ? "is-zoomed" : "",
        isDragging ? "is-dragging" : "",
    ].filter(Boolean).join(" ");

    return createPortal(
        <div className="product-image-viewer">
            <section
                ref={dialogRef}
                className="product-image-viewer__dialog"
                role="dialog"
                aria-modal="true"
                aria-label={t("productDetail.imageViewerStage")}
                tabIndex={-1}
            >
                <div
                    ref={stageRef}
                    className={stageClassName}
                    onPointerDown={handleStagePointerDown}
                    onPointerMove={handleStagePointerMove}
                    onPointerUp={handleStagePointerEnd}
                    onPointerCancel={handleStagePointerCancel}
                    onClick={handleStageClick}
                    onWheel={handleWheel}
                >
                    <img
                        ref={imageRef}
                        className="product-image-viewer__image"
                        src={activeImage.image_url}
                        alt={t("productDetail.photoAlt", {
                            name: productName,
                            index: activeIndex + 1,
                        })}
                        draggable={false}
                        onLoad={handleImageLoad}
                        style={{
                            transform: `translate3d(${position.x}px, ${position.y}px, 0) scale(${zoom})`,
                        }}
                    />
                </div>

                {images.length > 1 && (
                    <button
                        type="button"
                        className="product-image-viewer__navigation product-image-viewer__navigation--previous"
                        onClick={() => moveImage(-1)}
                        aria-label={t("productDetail.previousPhoto")}
                    >
                        <ArrowIcon direction="left" size={23} />
                    </button>
                )}

                {images.length > 1 && (
                    <button
                        type="button"
                        className="product-image-viewer__navigation product-image-viewer__navigation--next"
                        onClick={() => moveImage(1)}
                        aria-label={t("productDetail.nextPhoto")}
                    >
                        <ArrowIcon direction="right" size={23} />
                    </button>
                )}

                <button
                    ref={closeButtonRef}
                    type="button"
                    className="product-image-viewer__close-button"
                    onClick={onClose}
                    aria-label={t("productDetail.closeImageViewer")}
                >
                    <CloseIcon />
                </button>

                {images.length > 1 && (
                    <div
                        className="product-image-viewer__thumbnails"
                        role="group"
                        aria-label={t("productDetail.photos")}
                    >
                        {images.map((image, index) => (
                            <button
                                type="button"
                                key={image.id ?? `${image.image_url}-${index}`}
                                className={[
                                    "product-image-viewer__thumbnail",
                                    index === activeIndex ? "is-active" : "",
                                ].filter(Boolean).join(" ")}
                                onClick={() => selectImage(index)}
                                aria-label={t("productDetail.showPhoto", { index: index + 1 })}
                                aria-pressed={index === activeIndex}
                            >
                                <img src={image.image_url} alt="" loading="lazy" />
                            </button>
                        ))}
                    </div>
                )}
            </section>
        </div>,
        document.body,
    );
}
