"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

const MOBILE_QUERY = "(max-width: 639px)";

function subscribeToMobile(callback) {
  const media = window.matchMedia(MOBILE_QUERY);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

/** True on phone-sized viewports (< 640px). Always false during SSR. */
export function useIsMobile() {
  return useSyncExternalStore(
    subscribeToMobile,
    () => window.matchMedia(MOBILE_QUERY).matches,
    () => false,
  );
}

/** Locks page scroll while `active` is true (used by sheets and modals). */
export function useBodyScrollLock(active) {
  useEffect(() => {
    if (!active) return undefined;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [active]);
}

/**
 * Floating panel used by Dropdown, CalendarPicker and ActionMenu.
 *
 * - Desktop/tablet: anchored to `anchorRef`, flips above when there is no room
 *   below and stays inside the viewport.
 * - Phones: rendered as a bottom sheet with a backdrop, grab handle and title,
 *   which is far easier to use with a thumb than a tiny floating menu.
 *
 * Closes on outside press and Escape. `layoutKey` re-measures the panel when
 * its content height changes (for example a filtered option list).
 */
export function Popover({
  open,
  anchorRef,
  onClose,
  title,
  children,
  align = "start",
  width = "anchor",
  minWidth = 224,
  maxHeight = 380,
  layoutKey,
  panelRef: externalPanelRef,
  className = "",
  sheet = true,
  ...panelProps
}) {
  const isMobile = useIsMobile();
  const asSheet = sheet && isMobile;
  const internalPanelRef = useRef(null);
  const panelRef = externalPanelRef || internalPanelRef;
  const backdropRef = useRef(null);
  const [position, setPosition] = useState(null);
  const [viewportVersion, setViewportVersion] = useState(0);
  const onCloseRef = useRef(onClose);

  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });

  useBodyScrollLock(open && asSheet);

  useLayoutEffect(() => {
    if (!open || asSheet || !anchorRef?.current || !panelRef.current) return;
    const rect = anchorRef.current.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const margin = 8;
    const gap = 6;
    const panelWidth = Math.min(viewportWidth - margin * 2, width === "anchor" ? Math.max(rect.width, minWidth) : width);
    const contentHeight = Math.min(panelRef.current.scrollHeight, maxHeight);
    const spaceBelow = viewportHeight - rect.bottom - margin - gap;
    const spaceAbove = rect.top - margin - gap;
    const openAbove = spaceBelow < contentHeight && spaceAbove > spaceBelow;
    const available = Math.max(140, openAbove ? spaceAbove : spaceBelow);
    const height = Math.min(contentHeight, available);
    const preferredLeft = align === "end" ? rect.right - panelWidth : rect.left;
    const left = Math.max(margin, Math.min(preferredLeft, viewportWidth - panelWidth - margin));
    const top = openAbove ? rect.top - gap - height : rect.bottom + gap;
    setPosition({ top, left, width: panelWidth, maxHeight: Math.min(maxHeight, available) });
  }, [align, anchorRef, asSheet, layoutKey, maxHeight, minWidth, open, panelRef, viewportVersion, width]);

  useEffect(() => {
    if (!open) return undefined;

    function closeFromOutside(event) {
      const target = event.target;
      if (anchorRef?.current?.contains(target) || panelRef.current?.contains(target)) return;
      // Sheets close on backdrop *click* so the tap never falls through to the page.
      if (backdropRef.current && backdropRef.current === target) return;
      onCloseRef.current?.();
    }

    function closeFromKeyboard(event) {
      if (event.key !== "Escape") return;
      // Capture phase on window: stop Escape here so an enclosing Modal stays open.
      event.stopPropagation();
      onCloseRef.current?.();
      anchorRef?.current?.focus?.();
    }

    function updateFromViewportChange(event) {
      if (event?.target instanceof Node && panelRef.current?.contains(event.target)) return;
      setViewportVersion((version) => version + 1);
    }

    document.addEventListener("pointerdown", closeFromOutside);
    window.addEventListener("keydown", closeFromKeyboard, true);
    window.addEventListener("resize", updateFromViewportChange);
    window.addEventListener("scroll", updateFromViewportChange, true);
    return () => {
      document.removeEventListener("pointerdown", closeFromOutside);
      window.removeEventListener("keydown", closeFromKeyboard, true);
      window.removeEventListener("resize", updateFromViewportChange);
      window.removeEventListener("scroll", updateFromViewportChange, true);
    };
  }, [anchorRef, open, panelRef]);

  if (!open || typeof document === "undefined") return null;

  if (asSheet) {
    return createPortal(
      <div ref={backdropRef} data-overlay="" className="fixed inset-0 z-[1200] flex items-end bg-brand-950/45 animate-fade-in" onClick={(event) => event.target === event.currentTarget && onClose?.()}>
        <div
          ref={panelRef}
          className={`relative flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-surface pb-[env(safe-area-inset-bottom)] shadow-overlay animate-sheet-up ${className}`}
          {...panelProps}
        >
          <div className="flex shrink-0 items-center justify-between gap-3 px-5 pt-2.5 pb-2">
            <span className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-line-strong" aria-hidden="true" />
            <strong className="mt-3 truncate text-base font-semibold text-ink">{title}</strong>
            <button type="button" className="btn btn-ghost btn-icon btn-sm mt-2 -mr-2" onClick={onClose} aria-label="Close">
              <X />
            </button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col px-3 pb-3">{children}</div>
        </div>
      </div>,
      document.body,
    );
  }

  return createPortal(
    <div
      ref={panelRef}
      data-overlay=""
      className={`fixed z-[1200] flex flex-col overflow-hidden rounded-2xl border border-line bg-surface p-1.5 text-ink shadow-raised animate-pop-in ${className}`}
      style={position ? position : { top: 0, left: 0, width: minWidth, visibility: "hidden" }}
      {...panelProps}
    >
      {children}
    </div>,
    document.body,
  );
}
