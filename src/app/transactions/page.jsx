"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ClipboardCheck, PackageOpen } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { IssueModal } from "@/components/app/IssueModal";
import { api, conditions, filterRows } from "@/components/app/constants";
import { AppLayout, AsyncForm, ConfirmationDialog, Field, LoadingButton, Modal, TextArea, TransactionList, Title } from "@/components/app/ui";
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
  const { loading, message, setMessage, borrowers, equipment, transactions, loadData } = usePnwcData();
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

  return (
    <AppLayout activeView="Transactions" search={search} onSearch={setSearch} loading={loading} message={message}>
      <div className="actionHeader !flex !flex-col !gap-3 sm:!flex-row sm:!items-center sm:!justify-between">
        <Title eyebrow="Transaction module" title="" />
        <div className="actionHeaderActions !grid !w-full !grid-cols-2 !gap-2 sm:!flex sm:!w-auto">
          <Link className="secondaryButton !min-h-11 !justify-center !rounded-xl" href="/returns"><ClipboardCheck /> <span>Return history</span></Link>
          <button className="primaryButton !min-h-11 !justify-center !rounded-xl" onClick={() => setIssueModalOpen(true)}><PackageOpen /> <span>Lend equipment</span></button>
        </div>
      </div>
      <section className="glass filterPanel compactFilterPanel dateFilterPanel !grid !grid-cols-1 !gap-3 !rounded-2xl !p-3 sm:!grid-cols-2 sm:!p-4 xl:!grid-cols-4">
        <Field label="Status" value={filters.status} onChange={(value) => updateFilter("status", value)} options={["", "Active", "Partial", "Returned"]} />
        <Field label="Issued By" value={filters.issuedBy} onChange={(value) => updateFilter("issuedBy", value)} options={["", ...issuedByOptions]} />
        <Field label="From / To" type="date" mode="range" value={{ start: filters.from, end: filters.to }} onChange={(range) => setFilters((current) => ({ ...current, from: range.start, to: range.end }))} />
        <button type="button" className="secondaryButton !w-full" onClick={() => setFilters({ status: "", issuedBy: "", from: "", to: "" })}>Clear</button>
      </section>
      <TransactionList
        rows={visibleTransactions}
        empty="Nothing is on the move yet. Lend equipment to start the first record."
        actionLabel="Return"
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
          eyebrow="Transaction module"
          title="Delete transaction?"
          message="This will remove the lending record from transaction history."
          details={deletingTransaction.transactionId}
          confirmLabel="Delete Transaction"
          onCancel={() => setDeletingTransaction(null)}
          onConfirm={deleteTransaction}
        />
      )}
      {selectedTransaction && (
        <Modal className="receiveModal sm:!max-w-[960px]" title="Receive Equipment" subtitle="Select the equipment being returned." onClose={() => setSelectedTransaction(null)}>
          <AsyncForm className="formGrid !grid !grid-cols-1 !gap-4 sm:!grid-cols-2" onSubmit={completeReturn}>
            <div className="returnSummary span2 !grid !gap-1 !rounded-2xl !border !border-[#cfe1d7] !border-l-4 !border-l-[#217a67] !bg-[#f5faf7] !p-4 !shadow-none">
              <b>{selectedTransaction.transactionId}</b>
              <span>{selectedTransaction.borrowerName} · {getRemainingItems(selectedTransaction).reduce((sum, item) => sum + Number(item.quantity || 0), 0)} items remaining</span>
            </div>
            <div className="returnLines span2 !grid !gap-3 !rounded-2xl !border !border-[#dce4de] !bg-[#fafbf9] !p-3 sm:!p-4">
              <div className="productLinesHeader"><div><span>Products to return</span><small>Select the products being returned.</small></div><button type="button" className="selectAllReturnButton !min-h-9 !rounded-lg !px-3" onClick={() => setReturnForm((form) => ({ ...form, items: form.items.map((item) => ({ ...item, selected: !form.items.every((row) => row.selected) })) }))}>{returnForm.items.every((item) => item.selected) ? "Clear all" : "Select all"}</button></div>
              {getRemainingItems(selectedTransaction).map((item) => {
                const formItem = returnForm.items.find((row) => row.equipmentId === item.equipmentId) || { selected: false, quantity: item.quantity };
                return (
                  <label className={`returnLine${formItem.selected ? " selected" : ""} !grid !grid-cols-[24px_minmax(0,1fr)] !gap-3 !rounded-xl !p-3 sm:!grid-cols-[24px_minmax(0,1fr)_90px]`} key={item.equipmentId}>
                    <input className="returnCheck" type="checkbox" checked={Boolean(formItem.selected)} onChange={(event) => setReturnForm((form) => ({ ...form, items: form.items.map((row) => row.equipmentId === item.equipmentId ? { ...row, selected: event.target.checked } : row) }))} />
                    <span><b>{item.equipmentName}</b><small>{item.inventoryCode} - {item.quantity} remaining</small></span>
                    <input className="!col-span-2 !min-h-11 !w-full !rounded-xl !border-[#cbd6ce] !bg-white !px-3 !text-left sm:!col-span-1 sm:!text-center" aria-label={`Return quantity for ${item.equipmentName}`} min="1" max={item.quantity} type="number" value={formItem.quantity} disabled={!formItem.selected} onChange={(event) => setReturnForm((form) => ({ ...form, items: form.items.map((row) => row.equipmentId === item.equipmentId ? { ...row, quantity: event.target.value } : row) }))} />
                  </label>
                );
              })}
            </div>
            <Field label="Condition" value={returnForm.condition} onChange={(value) => setReturnForm((form) => ({ ...form, condition: value }))} options={conditions} />
            <div className="field"><span>Received By</span><div className="readonlyField accountReadOnly !flex !min-h-11 !items-center !rounded-xl !border-[#dce4de] !bg-[#f1f4f1] !px-3"><span>{user?.name || "Logged-in user"}</span></div></div>
            <Field label="Return Date" type="date" value={returnForm.returnDate} onChange={(value) => setReturnForm((form) => ({ ...form, returnDate: value }))} required />
            <TextArea label="Remarks · Optional" placeholder="Add return notes, damage details, or other remarks..." value={returnForm.remarks} onChange={(value) => setReturnForm((form) => ({ ...form, remarks: value }))} />
            <div className="span2 sticky -bottom-4 z-10 -mx-4 mt-1 flex flex-col-reverse gap-2 border-t border-[#dce4de] bg-white px-4 pt-4 pb-[max(0.25rem,env(safe-area-inset-bottom))] sm:-bottom-5 sm:-mx-5 sm:flex-row sm:justify-end sm:px-5 lg:-bottom-6 lg:-mx-6 lg:px-6">
              <button type="button" className="secondaryButton !min-h-11 !justify-center !rounded-xl sm:!w-auto" onClick={() => setSelectedTransaction(null)}>Cancel</button>
              <LoadingButton className="primaryButton !min-h-11 !justify-center !rounded-xl sm:!w-auto">Submit Return</LoadingButton>
            </div>
          </AsyncForm>
        </Modal>
      )}
      {editingTransaction && (
        <Modal eyebrow="Transaction module" title="Edit Transaction" onClose={() => setEditingTransaction(null)}>
          <AsyncForm className="formGrid !grid !grid-cols-1 !gap-3 sm:!grid-cols-2" onSubmit={saveTransaction}>
            <div className="returnSummary span2">
              <b>{editingTransaction.transactionId}</b>
              <span>{editingTransaction.borrowerName} - {editingTransaction.equipmentName}</span>
            </div>
            <Field label="Quantity" type="number" value={editingTransaction.quantity} onChange={(value) => updateEditingTransaction("quantity", value)} />
            <Field label="Issued By" value={editingTransaction.issuedBy || ""} onChange={(value) => updateEditingTransaction("issuedBy", value)} />
            <div className="field"><span>Received By</span><div className="readonlyField">{editingTransaction.receivedBy || "Not received yet"}</div></div>
            <Field label="Return Condition" value={editingTransaction.returnCondition || ""} onChange={(value) => updateEditingTransaction("returnCondition", value)} options={["", ...conditions]} />
            <TextArea label="Notes" value={editingTransaction.notes || ""} onChange={(value) => updateEditingTransaction("notes", value)} />
            <LoadingButton className="primaryButton span2">Save Transaction</LoadingButton>
          </AsyncForm>
        </Modal>
      )}
    </AppLayout>
  );
}

function LendSuccessModal({ transaction, onClose }) {
  const productCount = transaction.items?.length || 1;
  const totalQuantity = transaction.items?.reduce((sum, item) => sum + Number(item.quantity || 1), 0) || Number(transaction.quantity || 1);

  return (
    <Modal compact title="Lending complete" subtitle="The transaction and inventory were updated successfully." onClose={onClose}>
      <div className="grid justify-items-center gap-5 py-2 text-center sm:py-3">
        <div className="relative grid size-20 place-items-center">
          <span className="absolute inset-1 rounded-full bg-[#bde7d4] opacity-50 animate-[ping_900ms_ease-out_1]" aria-hidden="true" />
          <span className="relative grid size-16 place-items-center rounded-full bg-[#d9eee4] text-[#176453] shadow-[0_10px_28px_rgba(23,100,83,0.2)]">
            <Check className="h-8 w-8 stroke-[3] animate-[bounce_650ms_ease-out_1]" aria-hidden="true" />
          </span>
        </div>

        <div>
          <h2 className="m-0 text-xl font-extrabold tracking-tight text-[#1a2825]">Equipment lent successfully</h2>
          <p className="mt-2 mb-0 text-sm leading-6 text-[#66746f]">The lending record is ready and the available equipment stock has been adjusted.</p>
        </div>

        <div className="grid w-full grid-cols-2 gap-2 rounded-2xl border border-[#dce4de] bg-[#f8faf8] p-3 text-left">
          <div className="min-w-0 rounded-xl bg-white px-3 py-2.5"><span className="block text-[0.65rem] font-extrabold tracking-wide text-[#74817c] uppercase">Transaction</span><b className="mt-1 block truncate text-sm text-[#1a2825]">{transaction.transactionId}</b></div>
          <div className="min-w-0 rounded-xl bg-white px-3 py-2.5"><span className="block text-[0.65rem] font-extrabold tracking-wide text-[#74817c] uppercase">Borrower</span><b className="mt-1 block truncate text-sm text-[#1a2825]">{transaction.borrowerName || "Borrower"}</b></div>
          <div className="min-w-0 rounded-xl bg-white px-3 py-2.5"><span className="block text-[0.65rem] font-extrabold tracking-wide text-[#74817c] uppercase">Products</span><b className="mt-1 block text-sm text-[#1a2825]">{productCount}</b></div>
          <div className="min-w-0 rounded-xl bg-white px-3 py-2.5"><span className="block text-[0.65rem] font-extrabold tracking-wide text-[#74817c] uppercase">Total quantity</span><b className="mt-1 block text-sm text-[#1a2825]">{totalQuantity}</b></div>
        </div>

        <div className="grid w-full gap-2 sm:grid-cols-2">
          <button type="button" className="secondaryButton !min-h-11 !justify-center !rounded-xl" onClick={onClose}>Done</button>
          <Link className="primaryButton !min-h-11 !justify-center !rounded-xl no-underline" href={`/transactions/${transaction.id}`} onClick={onClose}>View transaction <ArrowRight className="h-4 w-4" /></Link>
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
