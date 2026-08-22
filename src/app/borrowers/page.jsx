"use client";

import { useState } from "react";
import { MapPin, MoreVertical, Phone } from "lucide-react";
import { api, emptyBorrower, filterRows } from "@/components/app/constants";
import { AppLayout, AsyncForm, ConfirmationDialog, DataPanel, Field, LoadingButton, Modal, RecordActions, TextArea } from "@/components/app/ui";
import { usePnwcData } from "@/components/app/usePnwcData";

export default function BorrowersPage() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ city: "", state: "", from: "", to: "" });
  const [editingBorrower, setEditingBorrower] = useState(null);
  const [deletingBorrower, setDeletingBorrower] = useState(null);
  const { loading, message, setMessage, borrowers, loadData } = usePnwcData();
  const cityOptions = uniqueValues(borrowers, "city");
  const stateOptions = uniqueValues(borrowers, "state");
  const visibleBorrowers = filterRows(borrowers, search, ["borrowerId", "code", "name", "phone", "address", "city", "state", "pincode"])
    .filter((borrower) => matchesValue(borrower.city, filters.city))
    .filter((borrower) => matchesValue(borrower.state, filters.state))
    .filter((borrower) => isWithinDateRange(borrower.createdAt, filters.from, filters.to));

  async function saveBorrower(event) {
    event.preventDefault();
    await api(`/api/borrowers/${editingBorrower.id}`, {
      method: "PATCH",
      body: JSON.stringify(editingBorrower),
    });
    setEditingBorrower(null);
    setMessage("Borrower updated.");
    await loadData();
  }

  async function deleteBorrower() {
    if (!deletingBorrower) return;
    await api(`/api/borrowers/${deletingBorrower.id}`, { method: "DELETE" });
    setDeletingBorrower(null);
    setMessage("Borrower deleted.");
    await loadData();
  }

  function updateBorrower(key, value) {
    setEditingBorrower((borrower) => ({ ...borrower, [key]: value }));
  }

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <AppLayout activeView="Borrowers" search={search} onSearch={setSearch} loading={loading} message={message}>
      <section className="glass filterPanel compactFilterPanel dateFilterPanel !grid !grid-cols-1 !gap-3 !rounded-2xl !p-3 sm:!grid-cols-2 sm:!p-4 xl:!grid-cols-4">
        <Field label="City" value={filters.city} onChange={(value) => updateFilter("city", value)} options={["", ...cityOptions]} />
        <Field label="State" value={filters.state} onChange={(value) => updateFilter("state", value)} options={["", ...stateOptions]} />
        <Field label="From / To" type="date" mode="range" value={{ start: filters.from, end: filters.to }} onChange={(range) => setFilters((current) => ({ ...current, from: range.start, to: range.end }))} />
        <button type="button" className="secondaryButton !w-full" onClick={() => setFilters({ city: "", state: "", from: "", to: "" })}>Clear</button>
      </section>
      <DataPanel title="Previous Borrowers" contentClassName="grid gap-3 md:gap-0" empty="Borrower history starts with the first equipment handover.">
        {visibleBorrowers.length ? (
          <>
            <div className="hidden grid-cols-[minmax(160px,1.1fr)_150px_minmax(300px,2.4fr)_40px] items-center gap-4 border-y border-[#dce4de] bg-[#f6f8f6] px-3 py-2.5 text-[0.64rem] font-extrabold tracking-[0.08em] text-[#74817c] uppercase md:grid">
              <span>Borrower</span><span>Phone</span><span>Address</span><span className="sr-only">Actions</span>
            </div>
            {visibleBorrowers.map((borrower) => {
              const fullAddress = borrower.address || "No address added";
              const borrowerCode = borrower.borrowerId || borrower.code || "—";
              const borrowerNumber = compactBorrowerNumber(borrowerCode);
              const actions = (
                <RecordActions
                  viewHref={`/borrowers/${borrower.id}`}
                  onEdit={() => setEditingBorrower({ ...emptyBorrower, ...borrower })}
                  onDelete={() => setDeletingBorrower(borrower)}
                  label="Borrower actions"
                  triggerIcon={MoreVertical}
                  triggerClassName="!h-9 !w-9 !rounded-[10px] !border-transparent !bg-transparent hover:!bg-[#eaf2ed]"
                />
              );
              return (
                <article className="relative min-w-0 rounded-[16px] border border-[#dce4de] bg-[#fbfcfa] p-4 transition hover:border-[#bad2c7] hover:bg-[#f8fbf9] md:grid md:grid-cols-[minmax(160px,1.1fr)_150px_minmax(300px,2.4fr)_40px] md:items-center md:gap-4 md:rounded-none md:border-x-0 md:border-t-0 md:bg-white md:px-3 md:py-3.5" key={borrower.id}>
                  <div className="flex min-w-0 items-center justify-between gap-3 md:contents">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="inline-flex h-8 min-w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#e4f2ea] px-2 text-xs font-extrabold text-[#176453]" title={borrowerCode}>{borrowerNumber}</span>
                      <strong className="min-w-0 truncate text-[0.95rem] font-[760] text-[#1a2825]">{borrower.name}</strong>
                    </div>
                    <div className="md:hidden">{actions}</div>
                  </div>

                  <div className="mt-4 grid min-w-0 gap-3 border-t border-[#e3e9e4] pt-3 min-[430px]:grid-cols-2 md:mt-0 md:block md:border-0 md:pt-0">
                    <div className="min-w-0">
                      <span className="mb-1.5 block text-[0.62rem] font-extrabold tracking-[0.07em] text-[#74817c] uppercase md:hidden">Phone</span>
                      <span className="flex min-w-0 items-center gap-2 text-sm font-semibold text-[#34453f]"><Phone className="h-4 w-4 shrink-0 text-[#6e827a]" /><span className="truncate">{borrower.phone || "Not added"}</span></span>
                    </div>
                    <div className="min-w-0 md:hidden">
                      <span className="mb-1.5 block text-[0.62rem] font-extrabold tracking-[0.07em] text-[#74817c] uppercase">Address</span>
                      <span className="flex min-w-0 items-start gap-2 text-sm leading-5 text-[#52615c]" title={fullAddress}><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#6e827a]" /><span className="min-w-0 truncate">{fullAddress}</span></span>
                    </div>
                  </div>

                  <div className="hidden min-w-0 items-center gap-2 text-sm text-[#52615c] md:flex" title={fullAddress}><MapPin className="h-4 w-4 shrink-0 text-[#6e827a]" /><span className="min-w-0 truncate">{fullAddress}</span></div>
                  <div className="hidden md:block">{actions}</div>
                </article>
              );
            })}
          </>
        ) : []}
      </DataPanel>
      {deletingBorrower && (
        <ConfirmationDialog
          eyebrow="Borrower module"
          title="Delete borrower?"
          message="This will remove the borrower record from the system."
          details={deletingBorrower.name}
          confirmLabel="Delete Borrower"
          onCancel={() => setDeletingBorrower(null)}
          onConfirm={deleteBorrower}
        />
      )}
      {editingBorrower && (
        <Modal eyebrow="Borrower module" title="Edit Borrower" onClose={() => setEditingBorrower(null)}>
          <AsyncForm className="formGrid !grid !grid-cols-1 !gap-3 sm:!grid-cols-2" onSubmit={saveBorrower}>
            <Field label="Borrower Name" value={editingBorrower.name} onChange={(value) => updateBorrower("name", value)} required />
            <Field label="Code" value={editingBorrower.code} onChange={(value) => updateBorrower("code", value)} />
            <Field label="Phone" value={editingBorrower.phone} onChange={(value) => updateBorrower("phone", value)} required />
            <Field label="Alternate Phone" value={editingBorrower.alternatePhone || ""} onChange={(value) => updateBorrower("alternatePhone", value)} />
            <Field label="Address Line 1" value={editingBorrower.addressLine1 || ""} onChange={(value) => updateBorrower("addressLine1", value)} />
            <Field label="Address Line 2" value={editingBorrower.addressLine2 || ""} onChange={(value) => updateBorrower("addressLine2", value)} />
            <Field label="City" value={editingBorrower.city || ""} onChange={(value) => updateBorrower("city", value)} />
            <Field label="State" value={editingBorrower.state || ""} onChange={(value) => updateBorrower("state", value)} />
            <Field label="Pincode" value={editingBorrower.pincode || ""} onChange={(value) => updateBorrower("pincode", value)} />
            <Field label="Emergency Contact" value={editingBorrower.emergencyContact || ""} onChange={(value) => updateBorrower("emergencyContact", value)} />
            <TextArea label="Notes" value={editingBorrower.notes || ""} onChange={(value) => updateBorrower("notes", value)} />
            <LoadingButton className="primaryButton span2">Save Borrower</LoadingButton>
          </AsyncForm>
        </Modal>
      )}
    </AppLayout>
  );
}

function uniqueValues(rows, key) {
  return [...new Set(rows.map((row) => row[key]).filter(Boolean))].sort();
}

function compactBorrowerNumber(value) {
  const text = String(value || "").trim();
  const numericSuffix = text.match(/\d+$/)?.[0];
  if (numericSuffix) return numericSuffix.slice(-2).padStart(2, "0");
  return text.slice(0, 3).toUpperCase() || "—";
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
