"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin, Phone, UserRoundPlus } from "lucide-react";
import { api, filterRows } from "@/components/app/constants";
import { getInitials } from "@/components/app/navigation";
import { BorrowerFormModal } from "@/components/app/BorrowerFormModal";
import { AppLayout, ConfirmationDialog, DataPanel, Field, FilterBar, RecordActions } from "@/components/app/ui";
import { usePnwcData } from "@/components/app/usePnwcData";

export default function BorrowersPage() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ city: "", state: "", from: "", to: "" });
  const [editingBorrower, setEditingBorrower] = useState(null);
  const [adding, setAdding] = useState(false);
  const [deletingBorrower, setDeletingBorrower] = useState(null);
  const { loading, message, setMessage, borrowers, loadData } = usePnwcData(["borrowers"]);
  const cityOptions = uniqueValues(borrowers, "city");
  const stateOptions = uniqueValues(borrowers, "state");
  const visibleBorrowers = filterRows(borrowers, search, ["borrowerId", "code", "name", "phone", "address", "city", "state", "pincode"])
    .filter((borrower) => matchesValue(borrower.city, filters.city))
    .filter((borrower) => matchesValue(borrower.state, filters.state))
    .filter((borrower) => isWithinDateRange(borrower.createdAt, filters.from, filters.to));

  // Deep link: /borrowers?add=1 opens the add form.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("add")) return;
    const timer = window.setTimeout(() => {
      setAdding(true);
      window.history.replaceState(null, "", "/borrowers");
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function refreshAfterSave(successMessage) {
    setMessage(successMessage);
    await loadData();
  }

  async function deleteBorrower() {
    if (!deletingBorrower) return;
    await api(`/api/borrowers/${deletingBorrower.id}`, { method: "DELETE" });
    setDeletingBorrower(null);
    setMessage("Borrower deleted.");
    await loadData();
  }

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  const activeFilterCount = [filters.city, filters.state, filters.from || filters.to].filter(Boolean).length;
  const columns = "md:grid-cols-[minmax(180px,1.2fr)_150px_minmax(220px,2fr)_40px]";

  return (
    <AppLayout activeView="Borrowers" search={search} onSearch={setSearch} loading={loading} message={message} actions={<button type="button" className="btn btn-primary" onClick={() => setAdding(true)}><UserRoundPlus /><span>Add borrower</span></button>}>
      <FilterBar activeCount={activeFilterCount} onClear={() => setFilters({ city: "", state: "", from: "", to: "" })}>
        <Field label="City" value={filters.city} onChange={(value) => updateFilter("city", value)} options={["", ...cityOptions]} emptyLabel="All cities" />
        <Field label="State" value={filters.state} onChange={(value) => updateFilter("state", value)} options={["", ...stateOptions]} emptyLabel="All states" />
        <Field label="Added between" type="date" mode="range" value={{ start: filters.from, end: filters.to }} onChange={(range) => setFilters((current) => ({ ...current, from: range.start, to: range.end }))} />
      </FilterBar>
      <DataPanel
        title="Borrowers"
        count={visibleBorrowers.length}
        contentClassName="grid gap-2.5 md:gap-0"
        emptyTitle={borrowers.length ? "No matching borrowers" : "No borrowers yet"}
        empty={borrowers.length ? "Try a different search or clear the filters." : "Add a borrower here, or when you lend equipment."}
      >
        {visibleBorrowers.length ? (
          <>
            <div className={`hidden items-center gap-4 rounded-xl bg-subtle px-3 py-2.5 text-xs font-medium text-muted md:grid ${columns}`}>
              <span>Borrower</span><span>Phone</span><span>Address</span><span className="sr-only">Actions</span>
            </div>
            {visibleBorrowers.map((borrower) => {
              const fullAddress = borrower.address || "No address added";
              const borrowerCode = borrower.borrowerId || borrower.code || "—";
              const actions = (
                <RecordActions
                  viewHref={`/borrowers/${borrower.id}`}
                  onEdit={() => setEditingBorrower(borrower)}
                  onDelete={() => setDeletingBorrower(borrower)}
                  label={`Actions for ${borrower.name}`}
                />
              );
              return (
                <article className={`relative min-w-0 rounded-2xl border border-line bg-surface p-3.5 transition-colors hover:border-brand-200 md:grid md:items-center md:gap-4 md:rounded-none md:border-x-0 md:border-t-0 md:px-3 md:py-3 md:hover:bg-subtle ${columns}`} key={borrower.id}>
                  <div className="flex min-w-0 items-center justify-between gap-3">
                    <Link href={`/borrowers/${borrower.id}`} className="flex min-w-0 items-center gap-3 no-underline">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-sm font-semibold text-brand-800" aria-hidden="true">{getInitials(borrower.name)}</span>
                      <span className="min-w-0">
                        <strong className="block truncate text-sm font-semibold text-ink hover:text-brand-800">{borrower.name}</strong>
                        <span className="block truncate font-mono text-xs text-muted">{borrowerCode}</span>
                      </span>
                    </Link>
                    <div className="-mr-1.5 md:hidden">{actions}</div>
                  </div>

                  <div className="mt-3 grid min-w-0 gap-1.5 border-t border-line pt-3 md:contents">
                    <a href={borrower.phone ? `tel:${borrower.phone}` : undefined} className="flex min-w-0 items-center gap-2 text-sm text-ink-soft no-underline md:pointer-events-none">
                      <Phone className="size-4 shrink-0 text-faint" aria-hidden="true" />
                      <span className="truncate">{borrower.phone || "Not added"}</span>
                    </a>
                    <span className="flex min-w-0 items-center gap-2 text-sm text-muted" title={fullAddress}>
                      <MapPin className="size-4 shrink-0 text-faint" aria-hidden="true" />
                      <span className="min-w-0 truncate">{fullAddress}</span>
                    </span>
                  </div>
                  <div className="hidden justify-end md:flex">{actions}</div>
                </article>
              );
            })}
          </>
        ) : null}
      </DataPanel>
      {deletingBorrower && (
        <ConfirmationDialog
          title="Delete borrower?"
          message="This removes the borrower record from the system."
          details={deletingBorrower.name}
          confirmLabel="Delete"
          onCancel={() => setDeletingBorrower(null)}
          onConfirm={deleteBorrower}
        />
      )}
      {editingBorrower && <BorrowerFormModal borrower={editingBorrower} borrowers={borrowers} onClose={() => setEditingBorrower(null)} onSaved={refreshAfterSave} />}
      {adding && <BorrowerFormModal borrowers={borrowers} onClose={() => setAdding(false)} onSaved={refreshAfterSave} />}
    </AppLayout>
  );
}

function uniqueValues(rows, key) {
  return [...new Set(rows.map((row) => row[key]).filter(Boolean))].sort();
}

function matchesValue(value, filter) {
  return !filter || String(value || "") === filter;
}

function isWithinDateRange(value, from, to) {
  if (!from && !to) return true;
  if (!value) return false;
  const time = new Date(value).setHours(0, 0, 0, 0);
  const fromTime = from ? new Date(from).setHours(0, 0, 0, 0) : -Infinity;
  const toTime = to ? new Date(to).setHours(23, 59, 59, 999) : Infinity;
  return time >= fromTime && time <= toTime;
}
