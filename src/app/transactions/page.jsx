"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ClipboardCheck, PackageOpen, RotateCcw } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { IssueModal } from "@/components/app/IssueModal";
import { api, conditions, filterRows } from "@/components/app/constants";
import { AppLayout, AsyncForm, ConfirmationDialog, Field, FilterBar, hapticSuccess, LoadingButton, Modal, ModalFooter, ReadOnlyField, TextArea, TransactionList } from "@/components/app/ui";
import { usePnwcData } from "@/components/app/usePnwcData";

function todayValue() {
  return new Date().toISOString().slice(0, 10);
}

export default function TransactionsPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ status: "", issuedBy: "", from: "", to: "" });
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [lendSuccess, setLendSuccess] = useState(null);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [deletingTransaction, setDeletingTransaction] = useState(null);
  const [returnForm, setReturnForm] = useState({
    condition: "Good",
    returnDate: todayValue(),
    remarks: "",
    items: [],
  });
  const { loading, message, setMessage, borrowers, equipment, transactions, loadData } = usePnwcData(["borrowers", "equipment", "transactions"]);
  const issuedByOptions = uniqueValues(transactions, "issuedBy");
  const visibleTransactions = filterRows(transactions, search, ["transactionId", "borrowerName", "borrowerPhone", "equipmentName", "inventoryCode", "status", "issuedBy", "receivedBy"])
    .filter((transaction) => matchesValue(transaction.status, filters.status))
    .filter((transaction) => matchesValue(transaction.issuedBy, filters.issuedBy))
    .filter((transaction) => isWithinDateRange(transaction.transactionDate, filters.from, filters.to));

  useEffect(() => {
    function openIssueEquipment() {
      setIssueModalOpen(true);
    }

    window.addEventListener("openIssueEquipment", openIssueEquipment);
    if (window.location.search.includes("issue=1")) {
      window.setTimeout(openIssueEquipment, 0);
      window.history.replaceState(null, "", "/transactions");
    }
    return () => window.removeEventListener("openIssueEquipment", openIssueEquipment);
  }, []);

  async function refreshAfterSave(createdTransaction) {
    setIssueModalOpen(false);
    setLendSuccess(createdTransaction);
    hapticSuccess();
    setMessage("Equipment lent and equipment status updated.");
    await loadData();
  }

  function openReturnModal(transaction) {
    setSelectedTransaction(transaction);
    const remainingItems = getRemainingItems(transaction);
    setReturnForm({
      condition: "Good",
      returnDate: todayValue(),
      remarks: "",
      items: remainingItems.map((item) => ({ equipmentId: item.equipmentId, quantity: item.quantity, selected: true })),
    });
  }

  async function completeReturn(event) {
    event.preventDefault();
    if (!selectedTransaction) return;
    const items = returnForm.items.filter((item) => item.selected).map(({ equipmentId, quantity }) => ({ equipmentId, quantity: Number(quantity), condition: returnForm.condition }));
    if (!items.length) return;

    try {
      await api(`/api/transactions/${selectedTransaction.id}/return`, {
        method: "PATCH",
        body: JSON.stringify({ ...returnForm, items }),
      });
      setSelectedTransaction(null);
      hapticSuccess();
      setMessage("Equipment returned and inventory updated.");
      await loadData();
    } catch (error) {
      setSelectedTransaction(null);
      setMessage(error.message || "This transaction is no longer available for return.");
      await loadData();
    }
  }

  async function saveTransaction(event) {
    event.preventDefault();
    await api(`/api/transactions/${editingTransaction.id}`, {
      method: "PATCH",
      body: JSON.stringify(editingTransaction),
    });
    setEditingTransaction(null);
    setMessage("Transaction updated.");
    await loadData();
  }

  async function deleteTransaction() {
    if (!deletingTransaction) return;
    await api(`/api/transactions/${deletingTransaction.id}`, { method: "DELETE" });
    setDeletingTransaction(null);
    setMessage("Transaction deleted.");
    await loadData();
  }

  function updateEditingTransaction(key, value) {
    setEditingTransaction((transaction) => ({ ...transaction, [key]: value }));
  }

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  const activeFilterCount = [filters.status, filters.issuedBy, filters.from || filters.to].filter(Boolean).length;

  return (
    <AppLayout
      activeView="Transactions"
      search={search}
      onSearch={setSearch}
      loading={loading}
      message={message}
      actions={(
        <>
          <Link className="btn btn-secondary" href="/returns"><ClipboardCheck /><span>Returns</span></Link>
          <button type="button" className="btn btn-primary" onClick={() => setIssueModalOpen(true)}><PackageOpen /><span>Lend equipment</span></button>
        </>
      )}
    >
      <FilterBar activeCount={activeFilterCount} onClear={() => setFilters({ status: "", issuedBy: "", from: "", to: "" })}>
        <Field label="Status" value={filters.status} onChange={(value) => updateFilter("status", value)} options={["", "Active", "Partial", "Returned"]} emptyLabel="All statuses" />
        <Field label="Issued by" value={filters.issuedBy} onChange={(value) => updateFilter("issuedBy", value)} options={["", ...issuedByOptions]} emptyLabel="Anyone" />
        <Field label="Issued between" type="date" mode="range" value={{ start: filters.from, end: filters.to }} onChange={(range) => setFilters((current) => ({ ...current, from: range.start, to: range.end }))} />
      </FilterBar>
      <TransactionList
        rows={visibleTransactions}
        title="All transactions"
        empty={transactions.length ? "Try a different search or clear the filters." : "Lend equipment to create the first record."}
        actionLabel="Receive return"
        onAction={openReturnModal}
        canAction={(transaction) => ["Active", "Partial"].includes(transaction.status)}
        getViewHref={(transaction) => `/transactions/${transaction.id}`}
        onEdit={setEditingTransaction}
        onDelete={setDeletingTransaction}
      />

      {issueModalOpen && <IssueModal borrowers={borrowers} equipment={equipment} onClose={() => setIssueModalOpen(false)} onSaved={refreshAfterSave} />}
      {lendSuccess && <LendSuccessModal transaction={lendSuccess} onClose={() => setLendSuccess(null)} />}
      {deletingTransaction && (
        <ConfirmationDialog
          title="Delete transaction?"
          message="This removes the lending record from transaction history."
          details={deletingTransaction.transactionId}
          confirmLabel="Delete"
          onCancel={() => setDeletingTransaction(null)}
          onConfirm={deleteTransaction}
        />
      )}
      {selectedTransaction && (
        <ReturnModal
          transaction={selectedTransaction}
          form={returnForm}
          setForm={setReturnForm}
          receiverName={user?.name}
          onClose={() => setSelectedTransaction(null)}
          onSubmit={completeReturn}
        />
      )}
      {editingTransaction && (
        <Modal title="Edit transaction" subtitle={`${editingTransaction.transactionId} · ${editingTransaction.borrowerName}`} size="md" onClose={() => setEditingTransaction(null)}>
          <AsyncForm className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={saveTransaction}>
            <Field label="Quantity" type="number" min="1" value={editingTransaction.quantity} onChange={(value) => updateEditingTransaction("quantity", value)} />
            <Field label="Issued by" value={editingTransaction.issuedBy || ""} onChange={(value) => updateEditingTransaction("issuedBy", value)} />
            <ReadOnlyField label="Received by">{editingTransaction.receivedBy || "Not received yet"}</ReadOnlyField>
            <Field label="Return condition" value={editingTransaction.returnCondition || ""} onChange={(value) => updateEditingTransaction("returnCondition", value)} options={["", ...conditions]} emptyLabel="Not recorded" />
            <TextArea label="Notes" value={editingTransaction.notes || ""} onChange={(value) => updateEditingTransaction("notes", value)} />
            <ModalFooter>
              <button type="button" className="btn btn-secondary" onClick={() => setEditingTransaction(null)}>Cancel</button>
              <LoadingButton>Save changes</LoadingButton>
            </ModalFooter>
          </AsyncForm>
        </Modal>
      )}
    </AppLayout>
  );
}

function ReturnModal({ transaction, form, setForm, receiverName, onClose, onSubmit }) {
  const remainingItems = getRemainingItems(transaction);
  const remainingCount = remainingItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const allSelected = form.items.every((item) => item.selected);
  const selectedCount = form.items.filter((item) => item.selected).length;

  function updateItem(equipmentId, patch) {
    setForm((current) => ({ ...current, items: current.items.map((row) => (row.equipmentId === equipmentId ? { ...row, ...patch } : row)) }));
  }

  return (
    <Modal title="Receive return" subtitle="Choose the items being returned and record their condition." onClose={onClose}>
      <AsyncForm className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
        <div className="col-span-full flex items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface text-brand-700"><RotateCcw className="size-[18px]" aria-hidden="true" /></span>
          <div className="min-w-0">
            <b className="block truncate text-sm font-semibold text-ink">{transaction.borrowerName}</b>
            <span className="block truncate text-xs text-brand-800">{transaction.transactionId} · {remainingCount} {remainingCount === 1 ? "item" : "items"} still out</span>
          </div>
        </div>

        <div className="col-span-full grid gap-2" role="group" aria-label="Items to return">
          <div className="flex items-center justify-between gap-3">
            <span className="label">Items to return <span className="font-normal text-muted">· {selectedCount} selected</span></span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm((current) => ({ ...current, items: current.items.map((item) => ({ ...item, selected: !allSelected })) }))}>
              {allSelected ? "Clear all" : "Select all"}
            </button>
          </div>
          {remainingItems.map((item) => {
            const formItem = form.items.find((row) => row.equipmentId === item.equipmentId) || { selected: false, quantity: item.quantity };
            return (
              <div key={item.equipmentId} className={`flex min-w-0 items-center gap-3 rounded-xl border px-3.5 py-3 transition-colors ${formItem.selected ? "border-brand-300 bg-brand-50/60" : "border-line bg-surface"}`}>
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                  <input className="size-5 shrink-0 accent-brand-700" type="checkbox" checked={Boolean(formItem.selected)} onChange={(event) => updateItem(item.equipmentId, { selected: event.target.checked })} />
                  <span className="min-w-0">
                    <b className="block truncate text-sm font-semibold text-ink">{item.equipmentName}</b>
                    <small className="block truncate text-xs text-muted">{item.inventoryCode} · {item.quantity} out</small>
                  </span>
                </label>
                <label className="flex shrink-0 items-center gap-2">
                  <span className="text-xs font-medium text-muted">Qty</span>
                  <input className="input w-16 px-2 text-center" aria-label={`Return quantity for ${item.equipmentName}`} min="1" max={item.quantity} type="number" inputMode="numeric" value={formItem.quantity} disabled={!formItem.selected} onChange={(event) => updateItem(item.equipmentId, { quantity: event.target.value })} />
                </label>
              </div>
            );
          })}
        </div>

        <Field label="Condition" value={form.condition} onChange={(value) => setForm((current) => ({ ...current, condition: value }))} options={conditions} />
        <Field label="Return date" type="date" value={form.returnDate} onChange={(value) => setForm((current) => ({ ...current, returnDate: value }))} required />
        <ReadOnlyField label="Received by" className="col-span-full sm:col-span-1">{receiverName || "Signed-in user"}</ReadOnlyField>
        <TextArea label="Remarks (optional)" placeholder="Damage details or other notes…" value={form.remarks} onChange={(value) => setForm((current) => ({ ...current, remarks: value }))} />
        <ModalFooter>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <LoadingButton disabled={!selectedCount}><Check /><span>Confirm return</span></LoadingButton>
        </ModalFooter>
      </AsyncForm>
    </Modal>
  );
}

function LendSuccessModal({ transaction, onClose }) {
  const productCount = transaction.items?.length || 1;
  const totalQuantity = transaction.items?.reduce((sum, item) => sum + Number(item.quantity || 1), 0) || Number(transaction.quantity || 1);
  const summary = [
    ["Transaction", transaction.transactionId],
    ["Borrower", transaction.borrowerName || "Borrower"],
    ["Products", productCount],
    ["Total quantity", totalQuantity],
  ];

  return (
    <Modal compact title="Lending complete" onClose={onClose}>
      <div className="grid justify-items-center gap-5 text-center">
        <div className="relative mt-1 grid size-20 place-items-center">
          <span className="absolute inset-1 animate-[ping_900ms_ease-out_1] rounded-full bg-brand-200 opacity-50" aria-hidden="true" />
          <span className="relative grid size-16 place-items-center rounded-full bg-brand-100 text-brand-700">
            <Check className="size-8" strokeWidth={3} aria-hidden="true" />
          </span>
        </div>
        <div>
          <h3 className="m-0 font-display text-xl font-bold tracking-tight text-ink">Equipment lent</h3>
          <p className="mt-1.5 mb-0 text-sm leading-6 text-muted">The loan is recorded and available stock has been updated.</p>
        </div>
        <dl className="m-0 grid w-full grid-cols-2 gap-2 text-left">
          {summary.map(([label, value]) => (
            <div className="min-w-0 rounded-xl bg-subtle px-3 py-2.5" key={label}>
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="m-0 mt-0.5 truncate text-sm font-semibold text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="grid w-full grid-cols-2 gap-2">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Done</button>
          <Link className="btn btn-primary" href={`/transactions/${transaction.id}`} onClick={onClose}>View <ArrowRight /></Link>
        </div>
      </div>
    </Modal>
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

function getRemainingItems(transaction) {
  const items = transaction.items?.length ? transaction.items : [{
    equipmentId: transaction.equipmentId,
    equipmentName: transaction.equipmentName,
    inventoryCode: transaction.inventoryCode,
    quantity: transaction.quantity || 1,
  }];
  const returned = new Map();
  (transaction.returnedItems || []).forEach((item) => {
    returned.set(item.equipmentId, (returned.get(item.equipmentId) || 0) + Number(item.quantity || 0));
  });
  return items.map((item) => ({
    ...item,
    quantity: Math.max(0, Number(item.quantity || 1) - (returned.get(item.equipmentId) || 0)),
  })).filter((item) => item.quantity > 0);
}
