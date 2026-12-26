import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from "react";

type Point = {
    x: number;
    y: number;
};

type DragState = {
    pointerId: number;
    pointerX: number;
    pointerY: number;
    originX: number;
    originY: number;
};

type PinchState = {
    distance: number;
    zoom: number;
};

type UseProductImageViewerOptions = {
    activeIndex: number;
    imageCount: number;
    onActiveIndexChange: (index: number) => void;
    onClose: () => void;
};

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;

function getDistance(first: Point, second: Point): number {
    return Math.hypot(second.x - first.x, second.y - first.y);
}

export function useProductImageViewer({
    activeIndex,
    imageCount,
    onActiveIndexChange,
    onClose,
}: UseProductImageViewerOptions) {
    const dialogRef = useRef<HTMLElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const imageRef = useRef<HTMLImageElement>(null);
    const previousFocusRef = useRef<HTMLElement | null>(null);
    const pointersRef = useRef(new Map<number, Point>());
    const dragRef = useRef<DragState | null>(null);
    const pinchRef = useRef<PinchState | null>(null);
    const [zoom, setZoom] = useState(MIN_ZOOM);
    const [position, setPosition] = useState<Point>({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);

    const clampPosition = useCallback((nextPosition: Point, scale: number): Point => {
        const stage = stageRef.current;
        if (!stage || scale <= MIN_ZOOM) return { x: 0, y: 0 };

        const stageWidth = stage.clientWidth;
        const stageHeight = stage.clientHeight;
        if (!stageWidth || !stageHeight) return { x: 0, y: 0 };

        const image = imageRef.current;
        const naturalWidth = image?.naturalWidth || stageWidth;
        const naturalHeight = image?.naturalHeight || stageHeight;
        const fitScale = Math.min(stageWidth / naturalWidth, stageHeight / naturalHeight);
        const maxX = Math.max(0, (naturalWidth * fitScale * scale - stageWidth) / 2);
        const maxY = Math.max(0, (naturalHeight * fitScale * scale - stageHeight) / 2);

        return {
            x: Math.max(-maxX, Math.min(maxX, nextPosition.x)),
            y: Math.max(-maxY, Math.min(maxY, nextPosition.y)),
        };
    }, []);

    const resetView = useCallback(() => {
        setZoom(MIN_ZOOM);
        setPosition({ x: 0, y: 0 });
        dragRef.current = null;
        pinchRef.current = null;
        pointersRef.current.clear();
        setIsDragging(false);
    }, []);

    const updateZoom = useCallback((requestedZoom: number) => {
        const nextZoom = Math.max(
            MIN_ZOOM,
            Math.min(MAX_ZOOM, Math.round(requestedZoom * 100) / 100),
        );

        setZoom(nextZoom);
        setPosition((current) => clampPosition(current, nextZoom));
        if (nextZoom === MIN_ZOOM) {
            setPosition({ x: 0, y: 0 });
        }
    }, [clampPosition]);

    const selectImage = useCallback((index: number) => {
        if (index < 0 || index >= imageCount || index === activeIndex) return;
        onActiveIndexChange(index);
        resetView();
    }, [activeIndex, imageCount, onActiveIndexChange, resetView]);

    const moveImage = useCallback((direction: -1 | 1) => {
        if (imageCount < 2) return;
        selectImage((activeIndex + direction + imageCount) % imageCount);
    }, [activeIndex, imageCount, selectImage]);

    const zoomIn = useCallback(() => {
        updateZoom(zoom + ZOOM_STEP);
    }, [updateZoom, zoom]);

    const zoomOut = useCallback(() => {
        updateZoom(zoom - ZOOM_STEP);
    }, [updateZoom, zoom]);

    const toggleZoom = useCallback(() => {
        updateZoom(zoom === MIN_ZOOM ? 2 : MIN_ZOOM);
    }, [updateZoom, zoom]);

    useEffect(() => {
        const previousBodyOverflow = document.body.style.overflow;
        const previousRootOverflow = document.documentElement.style.overflow;
        previousFocusRef.current = document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        document.body.style.overflow = "hidden";
        document.documentElement.style.overflow = "hidden";
        closeButtonRef.current?.focus();

        return () => {
            document.body.style.overflow = previousBodyOverflow;
            document.documentElement.style.overflow = previousRootOverflow;
            previousFocusRef.current?.focus();
        };
    }, []);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();
                onClose();
                return;
            }

            if (event.key === "Tab") {
                const dialog = dialogRef.current;
                if (!dialog) return;

                const focusableElements = Array.from(
                    dialog.querySelectorAll<HTMLButtonElement>("button:not([disabled])"),
                );
                const firstElement = focusableElements[0];
                const lastElement = focusableElements[focusableElements.length - 1];
                if (!firstElement || !lastElement) return;

                if (!dialog.contains(document.activeElement)) {
                    event.preventDefault();
                    firstElement.focus();
                } else if (event.shiftKey && document.activeElement === firstElement) {
                    event.preventDefault();
                    lastElement.focus();
                } else if (!event.shiftKey && document.activeElement === lastElement) {
                    event.preventDefault();
                    firstElement.focus();
                }
                return;
            }

            if (event.altKey || event.ctrlKey || event.metaKey) return;

            if (event.key === "ArrowLeft") {
                event.preventDefault();
                moveImage(-1);
            } else if (event.key === "ArrowRight") {
                event.preventDefault();
                moveImage(1);
            } else if (event.key === "+" || event.key === "=") {
                event.preventDefault();
                updateZoom(zoom + ZOOM_STEP);
            } else if (event.key === "-" || event.key === "_") {
                event.preventDefault();
                updateZoom(zoom - ZOOM_STEP);
            } else if (event.key === "0") {
                event.preventDefault();
                resetView();
            }
        };

        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [moveImage, onClose, resetView, updateZoom, zoom]);

    useEffect(() => {
        resetView();
    }, [activeIndex, resetView]);

    useEffect(() => {
        const handleResize = () => {
            setPosition((current) => clampPosition(current, zoom));
        };

        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, [clampPosition, zoom]);

    const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);

        const pointers = pointersRef.current;
        pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

        if (pointers.size >= 2) {
            const [first, second] = Array.from(pointers.values());
            pinchRef.current = {
                distance: getDistance(first, second),
                zoom,
            };
            dragRef.current = null;
            setIsDragging(false);
            return;
        }

        if (zoom > MIN_ZOOM) {
            dragRef.current = {
                pointerId: event.pointerId,
                pointerX: event.clientX,
                pointerY: event.clientY,
                originX: position.x,
                originY: position.y,
            };
            setIsDragging(true);
        }
    };

    const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        const pointers = pointersRef.current;
        if (!pointers.has(event.pointerId)) return;

        pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

        if (pointers.size >= 2 && pinchRef.current) {
            const [first, second] = Array.from(pointers.values());
            const distance = getDistance(first, second);
            if (pinchRef.current.distance > 0) {
                updateZoom(pinchRef.current.zoom * distance / pinchRef.current.distance);
            }
            return;
        }

        const drag = dragRef.current;
        if (!drag || drag.pointerId !== event.pointerId || zoom <= MIN_ZOOM) return;

        setPosition(clampPosition({
            x: drag.originX + event.clientX - drag.pointerX,
            y: drag.originY + event.clientY - drag.pointerY,
        }, zoom));
    };

    const handlePointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
        pointersRef.current.delete(event.pointerId);

        if (pinchRef.current && pointersRef.current.size < 2) {
            pinchRef.current = null;
            const remainingPointer = Array.from(pointersRef.current.entries())[0];
            if (remainingPointer && zoom > MIN_ZOOM) {
                const [pointerId, point] = remainingPointer;
                dragRef.current = {
                    pointerId,
                    pointerX: point.x,
                    pointerY: point.y,
                    originX: position.x,
                    originY: position.y,
                };
                setIsDragging(true);
            } else {
                dragRef.current = null;
                setIsDragging(false);
            }
            return;
        }

        if (dragRef.current?.pointerId === event.pointerId) {
            dragRef.current = null;
            setIsDragging(false);
        }
        if (pointersRef.current.size === 0) {
            pinchRef.current = null;
            dragRef.current = null;
            setIsDragging(false);
        }
    };

    const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
        event.preventDefault();
        updateZoom(zoom + (event.deltaY < 0 ? 0.25 : -0.25));
    };

    const handleImageLoad = () => {
        setPosition((current) => clampPosition(current, zoom));
    };

    return {
        dialogRef,
        closeButtonRef,
        stageRef,
        imageRef,
        zoom,
        position,
        isDragging,
        resetView,
        zoomIn,
        zoomOut,
        canZoomIn: zoom < MAX_ZOOM,
        canZoomOut: zoom > MIN_ZOOM,
        moveImage,
        selectImage,
        toggleZoom,
        handlePointerDown,
        handlePointerMove,
        handlePointerEnd,
        handleWheel,
        handleImageLoad,
    };
}
