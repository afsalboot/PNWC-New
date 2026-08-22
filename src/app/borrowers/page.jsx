"use client";

import { useState } from "react";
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
      <DataPanel title="Previous Borrowers" contentClassName="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" empty="Borrower history starts with the first equipment handover.">
        {visibleBorrowers.map((borrower) => (
          <article className="relative grid min-w-0 gap-4 rounded-[18px] border border-[#dce4de] bg-[#fbfcfa] p-4 transition hover:-translate-y-0.5 hover:border-[#bad2c7] hover:shadow-[0_14px_32px_rgba(24,48,41,0.09)]" key={borrower.id}>
            <div className="flex min-w-0 items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="block truncate text-[0.67rem] font-extrabold tracking-[0.09em] text-[#217a67] uppercase">{borrower.borrowerId}</span>
                <b className="mt-1 block truncate text-base text-[#1a2825]">{borrower.name}</b>
                <span className="block truncate text-xs text-[#74817c]">{borrower.phone || "No phone recorded"}</span>
              </div>
              <RecordActions
                viewHref={`/borrowers/${borrower.id}`}
                onEdit={() => setEditingBorrower({ ...emptyBorrower, ...borrower })}
                onDelete={() => setDeletingBorrower(borrower)}
              />
            </div>
            <div className="rounded-2xl border border-[#e3e9e4] bg-white px-3.5 py-3 text-sm leading-5 text-[#66746f]">
              {borrower.address || [borrower.city, borrower.state].filter(Boolean).join(", ") || "No address added."}
            </div>
            <div className="flex flex-wrap gap-2 border-t border-[#e3e9e4] pt-3 text-xs font-semibold text-[#52615c]">
              {borrower.city && <span className="rounded-full bg-[#edf3ef] px-2.5 py-1">{borrower.city}</span>}
              {borrower.state && <span className="rounded-full bg-[#edf3ef] px-2.5 py-1">{borrower.state}</span>}
              {!borrower.city && !borrower.state && <span>Location not added</span>}
            </div>
          </article>
        ))}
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
