"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { Info, Package, Plus, Trash2 } from "lucide-react";
import { api, conditions, formatDate } from "@/components/app/constants";
import { EquipmentPicker } from "@/components/app/IssueModal";
import { AppLayout, AsyncForm, ConfirmationDialog, DetailGrid, DetailPage, EmptyState, Field, LoadingButton, Modal, ModalFooter, ProductList, ReadOnlyField, RecordActions, TextArea } from "@/components/app/ui";
import { usePnwcData } from "@/components/app/usePnwcData";

export default function TransactionDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [deletingTransaction, setDeletingTransaction] = useState(false);
  const { loading, message, setMessage, equipment, transactions, loadData } = usePnwcData(["equipment", "transactions"]);
  const transaction = transactions.find((row) => row.id === params.id || row.transactionId === params.id || row.code === params.id);

  function getEditItems(row) {
    return row.items?.length ? row.items.map((item) => ({ equipmentId: item.equipmentId, quantity: item.quantity })) : [{ equipmentId: row.equipmentId, quantity: row.quantity || 1 }];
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
    if (!transaction) return;
    await api(`/api/transactions/${transaction.id}`, { method: "DELETE" });
    setDeletingTransaction(false);
    setMessage("Transaction deleted.");
    router.push("/transactions");
  }

  return (
    <AppLayout activeView="Transactions" title="Transaction" description="Loan details, items and return status." loading={loading} message={message}>
      {transaction ? (
        <DetailPage
          eyebrow="Transaction"
          title={transaction.borrowerName || "Transaction details"}
          recordId={transaction.transactionId}
          status={transaction.status}
          backHref="/transactions"
          backLabel="All transactions"
          actions={(
            <RecordActions
              label={`Actions for ${transaction.transactionId}`}
              onEdit={() => setEditingTransaction({ ...transaction, items: getEditItems(transaction) })}
              onDelete={() => setDeletingTransaction(true)}
            />
          )}
        >
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-5">
            <ProductList icon={Package} title="Items" subtitle="Issued together for this borrower" items={getProductItems(transaction)} />
            <DetailGrid
              icon={Info}
              title="Loan information"
              rows={[
                ["Borrower", transaction.borrowerName],
                ["Borrower phone", transaction.borrowerPhone],
                ["Issued on", formatDate(transaction.transactionDate)],
                ["Issued by", transaction.issuedBy],
                ["Returned on", formatDate(transaction.returnDate)],
                ["Received by", transaction.receivedBy],
                ["Return condition", transaction.returnCondition],
                ["Notes", transaction.notes],
              ]}
            />
          </div>
        </DetailPage>
      ) : <EmptyState title="Transaction not found" message="It may have been deleted." action={<Link className="btn btn-secondary" href="/transactions">Back to transactions</Link>} />}
      {editingTransaction && (
        <Modal title="Edit transaction" subtitle={`${editingTransaction.transactionId} · ${editingTransaction.borrowerName}`} onClose={() => setEditingTransaction(null)}>
          <AsyncForm className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={saveTransaction}>
            <div className="col-span-full grid gap-2">
              <span className="label">Items</span>
              {editingTransaction.items.map((item, index) => (
                <div className="grid grid-cols-[minmax(0,1fr)_72px_auto] items-end gap-2 rounded-xl border border-line bg-subtle p-2.5 sm:gap-3 sm:p-3" key={`${index}-${item.equipmentId}`}>
                  <EquipmentPicker
                    label={`Item ${index + 1}`}
                    equipment={equipment}
                    selectedId={item.equipmentId}
                    excludedIds={editingTransaction.items.filter((_, rowIndex) => rowIndex !== index).map((row) => row.equipmentId)}
                    onSelect={(value) => setEditingTransaction((current) => ({ ...current, items: current.items.map((row, rowIndex) => (rowIndex === index ? { ...row, equipmentId: value } : row)) }))}
                  />
                  <label className="grid gap-1.5">
                    <span className="label">Qty</span>
                    <input className="input px-2 text-center" min="1" type="number" inputMode="numeric" value={item.quantity} onChange={(event) => setEditingTransaction((current) => ({ ...current, items: current.items.map((row, rowIndex) => (rowIndex === index ? { ...row, quantity: event.target.value } : row)) }))} required />
                  </label>
                  <button type="button" className="btn btn-ghost btn-icon text-rose-700 hover:bg-rose-50 disabled:invisible" aria-label={`Remove item ${index + 1}`} disabled={editingTransaction.items.length <= 1} onClick={() => setEditingTransaction((current) => ({ ...current, items: current.items.filter((_, rowIndex) => rowIndex !== index) }))}><Trash2 /></button>
                </div>
              ))}
              <button type="button" className="btn btn-secondary btn-sm justify-self-start" onClick={() => setEditingTransaction((current) => ({ ...current, items: [...current.items, { equipmentId: "", quantity: 1 }] }))}><Plus /><span>Add item</span></button>
            </div>
            <Field label="Issued by" value={editingTransaction.issuedBy || ""} onChange={(value) => setEditingTransaction((current) => ({ ...current, issuedBy: value }))} />
            <ReadOnlyField label="Received by">{editingTransaction.receivedBy || "Not received yet"}</ReadOnlyField>
            <Field label="Return condition" value={editingTransaction.returnCondition || ""} onChange={(value) => setEditingTransaction((current) => ({ ...current, returnCondition: value }))} options={["", ...conditions]} emptyLabel="Not recorded" />
            <TextArea label="Notes" value={editingTransaction.notes || ""} onChange={(value) => setEditingTransaction((current) => ({ ...current, notes: value }))} />
            <ModalFooter>
              <button type="button" className="btn btn-secondary" onClick={() => setEditingTransaction(null)}>Cancel</button>
              <LoadingButton>Save changes</LoadingButton>
            </ModalFooter>
          </AsyncForm>
        </Modal>
      )}
      {deletingTransaction && (
        <ConfirmationDialog
          title="Delete transaction?"
          message="This removes the lending record from transaction history."
          details={transaction?.transactionId}
          confirmLabel="Delete"
          onCancel={() => setDeletingTransaction(false)}
          onConfirm={deleteTransaction}
        />
      )}
    </AppLayout>
  );
}

function getProductItems(transaction) {
  return transaction.items?.length ? transaction.items : [{ equipmentId: transaction.equipmentId, equipmentName: transaction.equipmentName, inventoryCode: transaction.inventoryCode, quantity: transaction.quantity || 1 }];
}
