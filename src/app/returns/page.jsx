"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeftRight } from "lucide-react";
import { api, conditions, filterRows } from "@/components/app/constants";
import { AppLayout, AsyncForm, ConfirmationDialog, Field, FilterBar, LoadingButton, Modal, ModalFooter, TextArea, TransactionList } from "@/components/app/ui";
import { usePnwcData } from "@/components/app/usePnwcData";

export default function ReturnsPage() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ receivedBy: "", condition: "", from: "", to: "" });
  const [editingReturn, setEditingReturn] = useState(null);
  const [deletingReturn, setDeletingReturn] = useState(null);
  const { loading, message, setMessage, transactions, loadData } = usePnwcData(["transactions"]);
  const returnedTransactions = transactions.filter((transaction) => transaction.status === "Returned");
  const receivedByOptions = uniqueValues(returnedTransactions, "receivedBy");
  const visibleTransactions = filterRows(returnedTransactions, search, ["transactionId", "borrowerName", "borrowerPhone", "equipmentName", "inventoryCode", "status", "issuedBy", "receivedBy", "returnCondition"])
    .filter((transaction) => matchesValue(transaction.receivedBy, filters.receivedBy))
    .filter((transaction) => matchesValue(transaction.returnCondition, filters.condition))
    .filter((transaction) => isWithinDateRange(transaction.returnDate, filters.from, filters.to));

  async function saveReturn(event) {
    event.preventDefault();
    await api(`/api/transactions/${editingReturn.id}`, {
      method: "PATCH",
      body: JSON.stringify(editingReturn),
    });
    setEditingReturn(null);
    setMessage("Return details updated.");
    await loadData();
  }

  async function deleteReturn() {
    if (!deletingReturn) return;
    await api(`/api/transactions/${deletingReturn.id}`, { method: "DELETE" });
    setDeletingReturn(null);
    setMessage("Return record deleted.");
    await loadData();
  }

  function updateReturn(key, value) {
    setEditingReturn((transaction) => ({ ...transaction, [key]: value }));
  }

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  const activeFilterCount = [filters.receivedBy, filters.condition, filters.from || filters.to].filter(Boolean).length;

  return (
    <AppLayout
      activeView="Returns"
      search={search}
      onSearch={setSearch}
      loading={loading}
      message={message}
      actions={<Link className="btn btn-secondary" href="/transactions"><ArrowLeftRight /><span>Transactions</span></Link>}
    >
      <FilterBar activeCount={activeFilterCount} onClear={() => setFilters({ receivedBy: "", condition: "", from: "", to: "" })}>
        <Field label="Received by" value={filters.receivedBy} onChange={(value) => updateFilter("receivedBy", value)} options={["", ...receivedByOptions]} emptyLabel="Anyone" />
        <Field label="Condition" value={filters.condition} onChange={(value) => updateFilter("condition", value)} options={["", ...conditions]} emptyLabel="Any condition" />
        <Field label="Returned between" type="date" mode="range" value={{ start: filters.from, end: filters.to }} onChange={(range) => setFilters((current) => ({ ...current, from: range.start, to: range.end }))} />
      </FilterBar>
      <TransactionList
        rows={visibleTransactions}
        title="Completed returns"
        empty={returnedTransactions.length ? "Try a different search or clear the filters." : "Returned equipment will appear here once a loan is closed."}
        getViewHref={(transaction) => `/returns/${transaction.id}`}
        onEdit={setEditingReturn}
        onDelete={setDeletingReturn}
      />
      {deletingReturn && (
        <ConfirmationDialog
          title="Delete return record?"
          message="This removes the completed return from history."
          details={deletingReturn.transactionId}
          confirmLabel="Delete"
          onCancel={() => setDeletingReturn(null)}
          onConfirm={deleteReturn}
        />
      )}
      {editingReturn && (
        <Modal title="Edit return" subtitle={`${editingReturn.transactionId} · ${editingReturn.borrowerName}`} size="md" onClose={() => setEditingReturn(null)}>
          <AsyncForm className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={saveReturn}>
            <Field label="Received by" value={editingReturn.receivedBy || ""} onChange={(value) => updateReturn("receivedBy", value)} />
            <Field label="Return condition" value={editingReturn.returnCondition || ""} onChange={(value) => updateReturn("returnCondition", value)} options={["", ...conditions]} emptyLabel="Not recorded" />
            <TextArea label="Notes" value={editingReturn.notes || ""} onChange={(value) => updateReturn("notes", value)} />
            <ModalFooter>
              <button type="button" className="btn btn-secondary" onClick={() => setEditingReturn(null)}>Cancel</button>
              <LoadingButton>Save changes</LoadingButton>
            </ModalFooter>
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
