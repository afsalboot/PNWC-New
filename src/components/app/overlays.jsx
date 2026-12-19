"use client";

import { Fragment, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { EllipsisVertical, Eye, Pencil, Trash2, TriangleAlert, X } from "lucide-react";
import { FormAlert, LoadingButton } from "./forms";
import { Popover, useBodyScrollLock } from "./Popover";

const modalSizes = {
  sm: "sm:max-w-md",
  md: "sm:max-w-2xl",
  lg: "sm:max-w-3xl",
  xl: "sm:max-w-5xl",
};

/** Closes on Escape (popovers stop their own Escape before it reaches here). */
function useEscape(onEscape) {
  const handlerRef = useRef(onEscape);
  useEffect(() => {
    handlerRef.current = onEscape;
  });
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") handlerRef.current?.();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);
}

/**
 * Dialog that is a bottom sheet on phones and a centered card from `sm` up.
 * Put form actions in <ModalFooter> so they stay pinned while the body scrolls.
 */
export function Modal({ title, subtitle, children, onClose, size = "lg", compact = false }) {
  const titleId = useId();
  const panelRef = useRef(null);
  useBodyScrollLock(true);
  useEscape(onClose);

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-brand-950/50 backdrop-blur-[2px] animate-fade-in sm:items-center sm:p-6" role="presentation" onMouseDown={onClose}>
      <section
        ref={panelRef}
        tabIndex={-1}
        className={`relative flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-surface shadow-overlay outline-none animate-sheet-up sm:max-h-[88dvh] sm:rounded-3xl sm:animate-pop-in ${modalSizes[compact ? "sm" : size] || modalSizes.lg}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <span className="absolute top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-line-strong sm:hidden" aria-hidden="true" />
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-4 pt-5 pb-3.5 sm:px-6 sm:pt-5 sm:pb-4">
          <div className="min-w-0">
            <h2 id={titleId} className="m-0 font-display text-lg leading-tight font-semibold tracking-tight text-ink sm:text-xl">{title}</h2>
            {subtitle && <p className="mt-1 mb-0 text-sm text-muted">{subtitle}</p>}
          </div>
          <button type="button" className="btn btn-ghost btn-icon btn-sm -mt-1 -mr-2 shrink-0" aria-label="Close" onClick={onClose}>
            <X />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">{children}</div>
      </section>
    </div>
  );
}

/** Sticky action bar for the bottom of a Modal body (place it inside the form grid). */
export function ModalFooter({ children, className = "" }) {
  return (
    <div className={`sticky -bottom-4 z-10 col-span-full -mx-4 -mb-4 mt-1 flex gap-2 border-t border-line bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur *:flex-1 sm:-bottom-5 sm:-mx-6 sm:-mb-5 sm:justify-end sm:px-6 sm:pb-4 sm:*:flex-none ${className}`}>
      {children}
    </div>
  );
}

export function ConfirmationDialog({
  title,
  message,
  details,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const titleId = useId();
  useBodyScrollLock(true);
  useEscape(() => !confirming && onCancel());

  async function confirm() {
    if (confirming) return;
    setError("");
    setConfirming(true);
    try {
      await onConfirm();
    } catch (confirmError) {
      setError(confirmError?.message || "Unable to complete this action.");
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[110] flex items-end justify-center bg-brand-950/50 backdrop-blur-[2px] animate-fade-in sm:items-center sm:p-6" role="presentation" onMouseDown={() => !confirming && onCancel()}>
      <section
        className="grid w-full gap-5 rounded-t-3xl bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-overlay animate-sheet-up sm:max-w-md sm:rounded-3xl sm:p-6 sm:animate-pop-in"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-rose-50 text-rose-700">
            <TriangleAlert className="size-5" aria-hidden="true" />
          </span>
          <div className="grid min-w-0 gap-1.5">
            <h2 id={titleId} className="m-0 font-display text-lg font-semibold tracking-tight text-ink">{title}</h2>
            <p className="m-0 text-sm leading-6 text-muted">{message}</p>
            {details && <p className="m-0 mt-1 truncate rounded-lg bg-subtle px-3 py-2 text-sm font-semibold text-ink">{details}</p>}
          </div>
        </div>
        {error && <FormAlert>{error}</FormAlert>}
        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:justify-end">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={confirming}>{cancelLabel}</button>
          <LoadingButton type="button" variant="danger" onClick={confirm} loading={confirming}>
            <Trash2 />
            <span>{confirmLabel}</span>
          </LoadingButton>
        </div>
      </section>
    </div>
  );
}

/** Standard "⋮" menu for list rows: optional View / Edit / Delete plus custom actions. */
export function RecordActions({ viewHref, onEdit, onDelete, actions = [], label = "Record actions", triggerClassName = "" }) {
  const items = [
    ...actions,
    ...(viewHref ? [{ label: "View details", href: viewHref, icon: Eye }] : []),
    ...(onEdit ? [{ label: "Edit", onSelect: onEdit, icon: Pencil }] : []),
    ...(onDelete ? [{ label: "Delete", onSelect: onDelete, icon: Trash2, danger: true }] : []),
  ];

  if (!items.length) return null;
  return <ActionMenu items={items} label={label} triggerClassName={triggerClassName} />;
}

/**
 * Menu of actions. `trigger` replaces the default ⋮ icon (e.g. an avatar);
 * `header` renders above the items (e.g. the signed-in user's name).
 */
export function ActionMenu({ items, label = "Actions", trigger, triggerClassName = "", header, align = "end" }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);

  function selectAction(item) {
    setOpen(false);
    item.onSelect?.();
  }

  const itemClass = (item) => `flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-[0.9375rem] font-medium no-underline transition-colors sm:min-h-10 sm:text-sm [&_svg]:size-[18px] [&_svg]:shrink-0 ${item.danger ? "text-rose-700 hover:bg-rose-50 [&_svg]:text-rose-600" : "text-ink hover:bg-subtle [&_svg]:text-muted"}`;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={trigger ? triggerClassName : `btn btn-ghost btn-icon btn-sm text-muted ${open ? "bg-brand-50 text-brand-900" : ""} ${triggerClassName}`}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((current) => !current);
        }}
      >
        {trigger || <EllipsisVertical />}
      </button>
      <Popover open={open} anchorRef={triggerRef} onClose={() => setOpen(false)} title={label} width={224} align={align} role="menu" aria-label={label}>
        {header && <div className="mb-1 border-b border-line px-3 pt-1.5 pb-2.5">{header}</div>}
        <div className="grid gap-0.5">
          {items.map((item) => {
            const Icon = item.icon;
            const content = <>{Icon && <Icon aria-hidden="true" />}<span className="truncate">{item.label}</span></>;
            const entry = item.href ? (
              <Link href={item.href} role="menuitem" className={itemClass(item)} onClick={() => setOpen(false)}>{content}</Link>
            ) : (
              <button type="button" role="menuitem" className={itemClass(item)} onClick={() => selectAction(item)}>{content}</button>
            );
            // `separated: true` draws a divider above the item (e.g. Sign out).
            return (
              <Fragment key={`${item.label}-${item.href || ""}`}>
                {item.separated && <div className="mx-1 my-1 h-px bg-line" role="separator" />}
                {entry}
              </Fragment>
            );
          })}
        </div>
      </Popover>
    </>
  );
}
