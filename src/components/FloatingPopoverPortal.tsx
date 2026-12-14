import React, { useLayoutEffect, useEffect, useRef, useState, useCallback } from "react";
import { ModalPortal } from "./ModalPortal";

export interface FloatingPopoverPortalProps {
  isOpen: boolean;
  anchorEl: HTMLElement | null;
  onClose: () => void;
  preferredWidth?: number;
  align?: "start" | "end";
  offset?: number;
  viewportMargin?: number;
  zIndexClass?: string;
  role?: string;
  ariaLabel?: string;
  className?: string;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  children: React.ReactNode;
}

interface PopoverCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  ready: boolean;
}

/**
 * Renders a floating popover/flyout/dropdown inside a top-level portal (`document.body`)
 * with automatic viewport clamping and vertical flip so popovers are NEVER clipped
 * by ancestor `overflow-hidden` cards, modals, or viewport edges.
 */
export const FloatingPopoverPortal: React.FC<FloatingPopoverPortalProps> = ({
  isOpen,
  anchorEl,
  onClose,
  preferredWidth = 320,
  align = "start",
  offset = 8,
  viewportMargin = 12,
  zIndexClass = "z-[1250]",
  role,
  ariaLabel,
  className = "",
  onMouseEnter,
  onMouseLeave,
  children,
}) => {
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<PopoverCoords>({
    top: -9999,
    left: -9999,
    width: preferredWidth,
    maxHeight: 420,
    ready: false,
  });

  const updatePosition = useCallback(() => {
    if (!anchorEl || typeof window === "undefined") return;

    const anchorRect = anchorEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Close automatically if the anchor scrolled completely out of the viewport
    if (
      anchorRect.bottom < -40 ||
      anchorRect.top > vh + 40 ||
      anchorRect.right < -40 ||
      anchorRect.left > vw + 40
    ) {
      onClose();
      return;
    }

    const width = Math.min(preferredWidth, Math.max(200, vw - viewportMargin * 2));
    const measuredHeight = popoverRef.current?.offsetHeight || 280;

    // Horizontal positioning with strict viewport clamping
    const idealLeft =
      align === "end" ? anchorRect.right - width : anchorRect.left;
    const left = Math.max(
      viewportMargin,
      Math.min(idealLeft, vw - width - viewportMargin)
    );

    // Vertical positioning: prefer below, flip above if more room above
    const spaceBelow = vh - anchorRect.bottom - offset - viewportMargin;
    const spaceAbove = anchorRect.top - offset - viewportMargin;

    let top: number;
    let maxHeight: number;

    if (spaceBelow >= measuredHeight || spaceBelow >= spaceAbove) {
      top = Math.max(viewportMargin, anchorRect.bottom + offset);
      maxHeight = Math.max(160, vh - top - viewportMargin);
    } else {
      maxHeight = Math.max(160, spaceAbove);
      const clampedHeight = Math.min(measuredHeight, maxHeight);
      top = Math.max(viewportMargin, anchorRect.top - offset - clampedHeight);
    }

    setCoords({
      top: Math.round(top),
      left: Math.round(left),
      width: Math.round(width),
      maxHeight: Math.round(maxHeight),
      ready: true,
    });
  }, [anchorEl, preferredWidth, align, offset, viewportMargin, onClose]);

  // Measure and position immediately before paint, and again once content height settles
  useLayoutEffect(() => {
    if (!isOpen || !anchorEl) {
      setCoords((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    updatePosition();
    const rafId = requestAnimationFrame(updatePosition);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, anchorEl, updatePosition]);

  // Keep aligned on scroll (any scrollable ancestor) and window resize
  useEffect(() => {
    if (!isOpen || !anchorEl) return;

    const handleScrollOrResize = () => updatePosition();
    window.addEventListener("resize", handleScrollOrResize, { passive: true });
    window.addEventListener("scroll", handleScrollOrResize, {
      passive: true,
      capture: true,
    });

    return () => {
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, true);
    };
  }, [isOpen, anchorEl, updatePosition]);

  // Dismiss on outside click or Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (anchorEl?.contains(target)) return;
      onClose();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, anchorEl, onClose]);

  if (!isOpen || !anchorEl) return null;

  return (
    <ModalPortal>
      <div
        ref={popoverRef}
        role={role}
        aria-label={ariaLabel}
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        style={{
          position: "fixed",
          top: coords.top,
          left: coords.left,
          width: coords.width,
          maxHeight: coords.maxHeight,
          opacity: coords.ready ? 1 : 0,
        }}
        className={`${zIndexClass} overflow-y-auto overscroll-contain transition-opacity duration-150 ${className}`}
      >
        {children}
      </div>
    </ModalPortal>
  );
};
