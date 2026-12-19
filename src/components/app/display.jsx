"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ChevronRight, Inbox, SlidersHorizontal } from "lucide-react";
import { formatDate } from "./constants";
import { RecordActions } from "./overlays";

const pillTones = {
  active: "bg-sky-50 text-sky-700 ring-sky-200",
  rented: "bg-sky-50 text-sky-700 ring-sky-200",
  partial: "bg-amber-50 text-amber-800 ring-amber-200",
  fair: "bg-amber-50 text-amber-800 ring-amber-200",
  returned: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  available: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  excellent: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  good: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  maintenance: "bg-rose-50 text-rose-700 ring-rose-200",
  repairneeded: "bg-rose-50 text-rose-700 ring-rose-200",
};

/** Status badge. Colour is picked from the text (Active, Returned, Maintenance…). */
export function Pill({ children, className = "" }) {
  const key = String(children || "").replaceAll(" ", "").toLowerCase();
  return <span className={`badge ring-1 ring-inset ${pillTones[key] || "bg-subtle text-muted ring-line"} ${className}`}>{children}</span>;
}

export function Title({ title }) {
  if (!title) return null;
  return <h2 className="m-0 font-display text-lg font-semibold tracking-tight text-ink">{title}</h2>;
}

/** Card header: optional icon tile, title, subtitle and a right-aligned action. */
export function SectionHeader({ icon: Icon, title, subtitle, action, className = "" }) {
  return (
    <div className={`flex min-w-0 items-start justify-between gap-3 ${className}`}>
      <div className="flex min-w-0 items-center gap-3">
        {Icon && (
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <Icon className="size-[18px]" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="m-0 truncate font-display text-base font-semibold tracking-tight text-ink sm:text-[1.0625rem]">{title}</h2>
          {subtitle && <p className="mt-0.5 mb-0 text-sm text-muted">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title = "Nothing here yet", message, action, compact = false }) {
  return (
    <div className={`grid place-items-center rounded-2xl border border-dashed border-line-strong bg-subtle text-center ${compact ? "min-h-40 px-5 py-8" : "min-h-56 px-6 py-12"}`}>
      <div className="grid max-w-sm justify-items-center gap-2">
        <span className="grid size-12 place-items-center rounded-2xl bg-surface text-brand-600 shadow-card">
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <b className="mt-1 text-sm font-semibold text-ink">{title}</b>
        {message && <span className="text-sm leading-6 text-muted">{message}</span>}
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
}

/** Card that shows its children, or an EmptyState when there are none. */
export function DataPanel({ title, subtitle, icon, action, count, empty, emptyTitle, children, contentClassName = "grid gap-3" }) {
  const hasRows = Array.isArray(children) ? children.length > 0 : Boolean(children);
  return (
    <section className="card p-3 sm:p-5">
      {(title || count !== undefined) && (
        <SectionHeader
          className="mb-4 px-1 sm:px-0"
          icon={icon}
          title={title || "Records"}
          subtitle={subtitle}
          action={action ?? (count !== undefined ? <span className="badge bg-subtle text-muted before:hidden">{count} {count === 1 ? "record" : "records"}</span> : null)}
        />
      )}
      {hasRows ? <div className={contentClassName}>{children}</div> : <EmptyState title={emptyTitle || "No records found"} message={empty} />}
    </section>
  );
}

/**
 * Filter controls. On phones they collapse behind a "Filters" toggle that shows
 * how many filters are active; from `md` up they are always visible.
 */
export function FilterBar({ children, activeCount = 0, onClear }) {
  const [open, setOpen] = useState(false);

  return (
    <section className="card p-3 sm:p-4" aria-label="Filters">
      <div className="flex items-center justify-between gap-2 md:hidden">
        <button type="button" className="btn btn-ghost btn-sm -ml-1 px-2 text-ink" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
          <SlidersHorizontal className="text-muted" />
          <span>Filters</span>
          {activeCount > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-accent-600 px-1.5 text-xs leading-5 font-semibold text-white">{activeCount}</span>}
          <ChevronRight className={`text-muted transition-transform ${open ? "rotate-90" : ""}`} />
        </button>
        {activeCount > 0 && onClear && <button type="button" className="btn btn-ghost btn-sm" onClick={onClear}>Clear all</button>}
      </div>
      <div className={`${open ? "mt-3 grid" : "hidden"} grid-cols-1 gap-3 sm:grid-cols-2 md:mt-0 md:grid md:grid-cols-[repeat(3,minmax(0,1fr))_auto] md:items-end`}>
        {children}
        {onClear && (
          <button type="button" className="btn btn-secondary hidden md:inline-flex" onClick={onClear} disabled={!activeCount}>
            Clear
          </button>
        )}
      </div>
    </section>
  );
}

export function DetailGrid({ rows, title = "Details", icon }) {
  const visibleRows = rows.filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== "");
  return (
    <section className="card p-4 sm:p-6">
      <SectionHeader icon={icon} title={title} className="mb-4" />
      {visibleRows.length ? (
        <dl className="m-0 grid grid-cols-1 gap-x-6 sm:grid-cols-2 xl:grid-cols-3">
          {visibleRows.map(([label, value]) => (
            <div className="grid min-w-0 gap-1 border-t border-line py-3" key={label}>
              <dt className="text-xs font-medium text-muted">{label}</dt>
              <dd className="m-0 min-w-0 text-sm font-semibold wrap-break-word text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      ) : <p className="m-0 text-sm text-muted">No additional details recorded.</p>}
    </section>
  );
}

/** Detail page header with a back link, record id chip, status and actions. */
export function DetailPage({ eyebrow, title, recordId, status, backHref, backLabel = "Back", actions, children }) {
  return (
    <div className="grid min-w-0 gap-4 lg:gap-5">
      <section className="card p-4 sm:p-6">
        {backHref && (
          <Link href={backHref} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted no-underline hover:text-brand-700">
            <ArrowLeft className="size-4" aria-hidden="true" />
            {backLabel}
          </Link>
        )}
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="min-w-0">
            {eyebrow && <p className="eyebrow m-0">{eyebrow}</p>}
            <h2 className="mt-1 mb-0 truncate font-display text-2xl font-bold tracking-tight text-ink sm:text-[1.75rem]">{title}</h2>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {recordId && <span className="inline-flex max-w-full rounded-lg bg-subtle px-2.5 py-1 font-mono text-xs font-semibold text-ink-soft ring-1 ring-line ring-inset"><span className="truncate">{recordId}</span></span>}
              {status && <Pill>{status}</Pill>}
            </div>
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      </section>
      {children}
    </div>
  );
}

/** Small numeric summary tile. */
export function StatTile({ label, value, className = "" }) {
  return (
    <div className={`card px-4 py-3.5 sm:px-5 sm:py-4 ${className}`}>
      <span className="block text-xs font-medium text-muted">{label}</span>
      <strong className="mt-1 block font-display text-2xl font-bold tracking-tight text-ink">{value}</strong>
    </div>
  );
}

/** Item list (equipment name + code + qty) used on transaction and return details. */
export function ProductList({ title, subtitle, items, icon }) {
  return (
    <section className="card p-4 sm:p-6">
      <SectionHeader icon={icon} title={title} subtitle={subtitle} className="mb-4" action={<span className="badge bg-subtle text-muted before:hidden">{items.length} {items.length === 1 ? "item" : "items"}</span>} />
      <ul className="m-0 grid list-none gap-2 p-0">
        {items.map((item, index) => (
          <li className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-line bg-subtle px-3.5 py-3" key={`${item.equipmentId}-${index}`}>
            <div className="min-w-0">
              <strong className="block truncate text-sm font-semibold text-ink">{item.equipmentName || "Equipment"}</strong>
              <span className="block truncate font-mono text-xs text-muted">{item.inventoryCode}</span>
            </div>
            <span className="shrink-0 rounded-lg bg-surface px-2.5 py-1 text-sm font-semibold text-ink ring-1 ring-line ring-inset">× {item.quantity}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PageSkeleton() {
  return (
    <div className="grid gap-4" role="status" aria-label="Loading">
      <span className="sr-only">Loading…</span>
      <div className="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 md:grid-cols-4" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, index) => <span className="skeleton h-11" key={index} />)}
      </div>
      <div className="card grid gap-4 p-4 sm:p-5" aria-hidden="true">
        <span className="skeleton h-5 w-40" />
        {Array.from({ length: 5 }).map((_, index) => (
          <div className="flex items-center gap-3" key={index}>
            <span className="skeleton size-10 shrink-0 rounded-xl" />
            <div className="grid flex-1 gap-2">
              <span className="skeleton h-3.5 w-3/5" />
              <span className="skeleton h-3 w-2/5" />
            </div>
            <span className="skeleton h-6 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Transactions as cards on phones and a table from `md` up.
 */
export function TransactionList({
  rows,
  empty,
  actionLabel,
  onAction,
  title = "Transactions",
  canAction,
  getViewHref,
  onEdit,
  onDelete,
}) {
  const hasAction = Boolean(actionLabel && onAction);
  const hasRowActions = Boolean(hasAction || getViewHref || onEdit || onDelete);
  const columns = "md:grid-cols-[minmax(130px,0.9fr)_minmax(150px,1fr)_minmax(170px,1.3fr)_minmax(110px,0.7fr)_40px]";

  function renderActions(transaction) {
    if (!hasRowActions) return null;
    const showAction = hasAction && (!canAction || canAction(transaction));
    return (
      <RecordActions
        viewHref={getViewHref?.(transaction)}
        onEdit={onEdit ? () => onEdit(transaction) : undefined}
        onDelete={onDelete ? () => onDelete(transaction) : undefined}
        actions={showAction ? [{ label: actionLabel, icon: Check, onSelect: () => onAction(transaction) }] : []}
        label={`Actions for ${transaction.transactionId}`}
      />
    );
  }

  return (
    <DataPanel title={title} count={rows.length} empty={empty} emptyTitle="No transactions found" contentClassName="grid gap-2.5 md:gap-0">
      {rows.length ? (
        <>
          <div className={`hidden items-center gap-4 rounded-xl bg-subtle px-3 py-2.5 text-xs font-medium text-muted md:grid ${columns}`}>
            <span>Transaction</span><span>Borrower</span><span>Equipment</span><span>Status</span><span className="sr-only">Actions</span>
          </div>
          {rows.map((transaction) => {
            const productCount = transaction.items?.length || 1;
            const viewHref = getViewHref?.(transaction);
            const equipmentLine = `${transaction.inventoryCode || ""}${productCount > 1 ? ` + ${productCount - 1} more` : ""}`;
            return (
              <article className={`relative min-w-0 rounded-2xl border border-line bg-surface p-3.5 transition-colors hover:border-brand-200 md:grid md:items-center md:gap-4 md:rounded-none md:border-x-0 md:border-t-0 md:px-3 md:py-3 md:hover:bg-subtle ${columns}`} key={transaction.id}>
                {/* Phone card */}
                <div className="md:hidden">
                  <div className="flex min-w-0 items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block truncate font-mono text-xs font-medium text-brand-700">{transaction.transactionId}</span>
                      {viewHref ? (
                        <Link href={viewHref} className="mt-0.5 block truncate text-base font-semibold text-ink no-underline">{transaction.borrowerName}</Link>
                      ) : (
                        <strong className="mt-0.5 block truncate text-base font-semibold text-ink">{transaction.borrowerName}</strong>
                      )}
                      <small className="block truncate text-xs text-muted">{transaction.borrowerPhone || "No phone recorded"}</small>
                    </div>
                    <div className="-mt-1 -mr-1.5 flex shrink-0 items-center gap-1">
                      <Pill>{transaction.status}</Pill>
                      {renderActions(transaction)}
                    </div>
                  </div>
                  <div className="mt-3 rounded-xl bg-subtle px-3 py-2.5">
                    <span className="block truncate text-sm font-medium text-ink-soft">{transaction.equipmentName}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted">{equipmentLine}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <span className="grid gap-0.5 text-muted">Issued <b className="truncate font-semibold text-ink-soft">{formatDate(transaction.transactionDate) || "—"}</b></span>
                    <span className="grid gap-0.5 text-muted">Returned <b className="truncate font-semibold text-ink-soft">{formatDate(transaction.returnDate) || "Pending"}</b></span>
                  </div>
                </div>

                {/* Table row */}
                <div className="hidden min-w-0 md:block">
                  {viewHref ? <Link href={viewHref} className="block truncate font-mono text-sm font-semibold text-ink no-underline hover:text-brand-700">{transaction.transactionId}</Link> : <b className="block truncate font-mono text-sm text-ink">{transaction.transactionId}</b>}
                  <span className="mt-0.5 block truncate text-xs text-muted">{formatDate(transaction.transactionDate)}</span>
                </div>
                <div className="hidden min-w-0 md:block"><b className="block truncate text-sm font-semibold text-ink">{transaction.borrowerName}</b><span className="mt-0.5 block truncate text-xs text-muted">{transaction.borrowerPhone || "No phone"}</span></div>
                <div className="hidden min-w-0 md:block"><b className="block truncate text-sm font-medium text-ink-soft">{transaction.equipmentName}</b><span className="mt-0.5 block truncate text-xs text-muted">{equipmentLine}</span></div>
                <div className="hidden min-w-0 md:block"><Pill>{transaction.status}</Pill><span className="mt-1 block truncate text-xs text-muted">{formatDate(transaction.returnDate) || "Pending return"}</span></div>
                <div className="hidden justify-end md:flex">{renderActions(transaction)}</div>
              </article>
            );
          })}
        </>
      ) : null}
    </DataPanel>
  );
}
