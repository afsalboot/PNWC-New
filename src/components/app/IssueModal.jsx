"use client";

import { useState } from "react";
import { Boxes, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api, emptyBorrower, emptyTransaction } from "./constants";
import { Dropdown, Field, LoadingButton, Modal, TextArea } from "./ui";

export function IssueModal({ borrowers, equipment, onClose, onSaved }) {
  const { user } = useAuth();
  const [borrowerSearch, setBorrowerSearch] = useState("");
  const [borrowerForm, setBorrowerForm] = useState(emptyBorrower);
  const [transactionForm, setTransactionForm] = useState({ ...emptyTransaction, items: [{ equipmentId: "", quantity: 1 }], issuedBy: "" });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const availableEquipment = equipment.filter((equipment) => equipment.status === "Available" && Number(equipment.availableStock || 0) > 0);
  const normalizedBorrowerSearch = borrowerSearch.trim().toLowerCase();
  const matchedBorrower = normalizedBorrowerSearch
    ? borrowers.find((borrower) => (
        borrower.phone?.toLowerCase().includes(normalizedBorrowerSearch)
        || borrower.name?.toLowerCase().includes(normalizedBorrowerSearch)
        || borrower.borrowerId?.toLowerCase().includes(normalizedBorrowerSearch)
        || borrower.code?.toLowerCase().includes(normalizedBorrowerSearch)
      ))
    : null;
  const isNewBorrower = Boolean(borrowerSearch.trim()) && !matchedBorrower;

  function updateBorrower(key, value) {
    setBorrowerForm((form) => ({ ...form, [key]: value }));
  }

  function updateBorrowerSearch(value) {
    setBorrowerSearch(value);
    setBorrowerForm((form) => {
      const trimmedValue = value.trim();
      if (/^\d/.test(trimmedValue)) {
        return { ...form, phone: trimmedValue };
      }
      return { ...form, name: value };
    });
  }

  function updateTransaction(key, value) {
    setFormError("");
    setTransactionForm((form) => ({ ...form, [key]: value }));
  }

  function updateItem(index, key, value) {
    setFormError("");
    setTransactionForm((form) => ({
      ...form,
      items: form.items.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item),
    }));
  }

  function addItem() {
    setTransactionForm((form) => ({ ...form, items: [...form.items, { equipmentId: "", quantity: 1 }] }));
  }

  function removeItem(index) {
    setTransactionForm((form) => ({ ...form, items: form.items.filter((_, itemIndex) => itemIndex !== index) }));
  }

  async function createTransaction(event) {
    event.preventDefault();
    setFormError("");
    setSaving(true);

    try {
      const items = transactionForm.items.map((item) => ({ equipmentId: item.equipmentId, quantity: Number(item.quantity || 1) }));
      if (!items.length || items.some((item) => !item.equipmentId || item.quantity < 1)) {
        throw new Error("Select equipment and quantity for every product.");
      }
      const duplicateIds = items.map((item) => item.equipmentId);
      if (new Set(duplicateIds).size !== duplicateIds.length) {
        throw new Error("Choose each product only once.");
      }
      for (const item of items) {
        const selectedEquipment = availableEquipment.find((equipment) => equipment.id === item.equipmentId);
        const availableStock = Number(selectedEquipment?.availableStock || 0);
        if (!selectedEquipment || item.quantity > availableStock) {
          throw new Error(`Only ${availableStock} available for ${selectedEquipment?.equipmentName || "the selected equipment"}.`);
        }
      }

      let borrowerId = matchedBorrower?.id;

      if (!borrowerId) {
        const borrower = await api("/api/borrowers", {
          method: "POST",
          body: JSON.stringify(borrowerForm),
        });
        borrowerId = borrower.id;
      }

      await api("/api/transactions", {
        method: "POST",
        body: JSON.stringify({ ...transactionForm, items, borrowerId, issuedBy: user?.name }),
      });
      setTransactionForm({ ...emptyTransaction, items: [{ equipmentId: "", quantity: 1 }], issuedBy: "" });
      setBorrowerForm(emptyBorrower);
      onSaved?.("Equipment lent and equipment status updated.");
      onClose();
    } catch (error) {
      setFormError(error.message || "Unable to lend equipment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Lend Equipment" eyebrow="Transaction module" className="!max-w-[900px]" onClose={onClose}>
      <form className="grid grid-cols-1 gap-3 sm:grid-cols-2" onSubmit={createTransaction}>
        <div className="span2 grid gap-3 rounded-2xl border border-[#dce4de] bg-[#fafbf9] p-3 sm:col-span-2 sm:p-4">
          <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><span className="block text-xs font-extrabold tracking-[0.08em] text-[#217a67] uppercase">Equipment selection</span><small className="text-xs leading-5 text-[#66746f]">Choose each product and confirm its quantity.</small></div><b className="shrink-0 rounded-full bg-[#d9eee4] px-3 py-1.5 text-xs text-[#143e34]">{transactionForm.items.length} product{transactionForm.items.length === 1 ? "" : "s"}</b></div>
          {transactionForm.items.map((item, index) => {
            const selectedEquipment = availableEquipment.find((equipment) => equipment.id === item.equipmentId);
            return (
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 rounded-[14px] border border-[#dce4de] bg-white p-2.5 sm:grid-cols-[minmax(0,1fr)_72px_auto] sm:gap-3 sm:p-3" key={`${index}-${item.equipmentId}`}>
                <EquipmentPicker
                  className="col-span-2 sm:col-span-1"
                  label={`Product ${index + 1}`}
                  equipment={availableEquipment}
                  selectedId={item.equipmentId}
                  excludedIds={transactionForm.items.filter((_, rowIndex) => rowIndex !== index).map((row) => row.equipmentId)}
                  onSelect={(value) => updateItem(index, "equipmentId", value)}
                />
                <label className="grid gap-1.5">
                  <span className="text-[0.65rem] font-extrabold tracking-[0.05em] text-[#5c6c67] uppercase">Qty</span>
                  <input className="min-h-11 w-full rounded-xl border border-[#cbd6ce] bg-[#f9faf8] px-2 text-center text-sm font-semibold outline-none focus:border-[#217a67] focus:ring-3 focus:ring-[#217a6720]" min="1" max={selectedEquipment?.availableStock || 1} type="number" value={item.quantity} onChange={(event) => updateItem(index, "quantity", event.target.value)} required />
                </label>
                {transactionForm.items.length > 1 && <button type="button" className="mb-0.5 grid h-11 w-11 place-items-center rounded-xl border border-[#efd0cd] bg-[#fff5f3] text-[#b5423c] hover:bg-[#ffe8e4]" aria-label={`Remove product ${index + 1}`} title="Remove product" onClick={() => removeItem(index)}><Trash2 /></button>}
              </div>
            );
          })}
          <button type="button" className="secondaryButton !inline-flex !w-full !items-center !justify-center !gap-2 !border-dashed !border-[#9fbdb1] !bg-[#f1f8f4] !text-[#176453]" onClick={addItem}><Plus /> <span>Add another product</span></button>
        </div>
        <label className="grid gap-1.5 sm:col-span-2">
          <span className="text-[0.68rem] font-extrabold tracking-[0.05em] text-[#5c6c67] uppercase">Borrower Name, ID or Phone</span>
          <input className="min-h-11 w-full rounded-xl border border-[#cbd6ce] bg-[#f9faf8] px-3 text-base outline-none focus:border-[#217a67] focus:bg-white focus:ring-3 focus:ring-[#217a6720] sm:text-sm" value={borrowerSearch} onChange={(event) => updateBorrowerSearch(event.target.value)} placeholder="Search an existing borrower or enter a new one" required />
        </label>
        {matchedBorrower && (
          <div className="grid gap-1 rounded-2xl border border-[#cfe3d8] bg-[#edf7f1] p-3 sm:col-span-2">
            <b>{matchedBorrower.name}</b>
            <span>{matchedBorrower.borrowerId} - {matchedBorrower.phone}</span>
            <p>{matchedBorrower.address || "Previous borrower found."}</p>
          </div>
        )}
        {isNewBorrower && (
          <>
            <Field label="Borrower Name" value={borrowerForm.name} onChange={(value) => updateBorrower("name", value)} required />
            <Field label="Code" value={borrowerForm.code} onChange={(value) => updateBorrower("code", value)} />
            <Field label="Phone" value={borrowerForm.phone} onChange={(value) => updateBorrower("phone", value)} required />
            <Field label="Address Line 1" value={borrowerForm.addressLine1} onChange={(value) => updateBorrower("addressLine1", value)} />
            <Field label="Address Line 2" value={borrowerForm.addressLine2} onChange={(value) => updateBorrower("addressLine2", value)} />
            <Field label="City" value={borrowerForm.city} onChange={(value) => updateBorrower("city", value)} />
            <Field label="State" value={borrowerForm.state} onChange={(value) => updateBorrower("state", value)} />
            <Field label="Pincode" value={borrowerForm.pincode} onChange={(value) => updateBorrower("pincode", value)} />
            <TextArea label="Borrower Notes" value={borrowerForm.notes} onChange={(value) => updateBorrower("notes", value)} />
          </>
        )}
        <Field label="Issued By" value={transactionForm.issuedBy || user?.name || ""} onChange={(value) => updateTransaction("issuedBy", value)} required />
        <TextArea label="Loan Notes" value={transactionForm.notes} onChange={(value) => updateTransaction("notes", value)} />
        {formError && <p className="formError span2 sm:col-span-2">{formError}</p>}
        <LoadingButton className="primaryButton span2 !min-h-12 sm:col-span-2" disabled={!availableEquipment.length} loading={saving}>Lend Equipment</LoadingButton>
      </form>
    </Modal>
  );
}

export function EquipmentPicker({ label = "Equipment", equipment, selectedId, excludedIds = [], onSelect, className = "" }) {
  const options = equipment
    .filter((item) => !excludedIds.includes(item.id))
    .map((item) => ({
      value: item.id,
      label: `${item.inventoryCode} - ${item.equipmentName}`,
      description: `${item.availableStock} available${item.category ? ` · ${item.category}` : ""}`,
      icon: Boxes,
    }));

  return (
    <div className={`relative grid min-w-0 gap-1.5 ${className}`.trim()}>
      <span className="text-[0.65rem] font-extrabold tracking-[0.05em] text-[#5c6c67] uppercase">{label}</span>
      <Dropdown value={selectedId} options={options} onChange={onSelect} placeholder="Select equipment" searchable searchPlaceholder="Search equipment or code" ariaLabel={label} />
    </div>
  );
}
