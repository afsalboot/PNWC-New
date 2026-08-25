"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Boxes, Search, Trash2, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api, emptyBorrower, emptyTransaction } from "./constants";
import { Dropdown, Field, FormAlert, LoadingButton, Modal, TextArea } from "./ui";

export function IssueModal({ borrowers, equipment, onClose, onSaved }) {
  const { user } = useAuth();
  const borrowerSearchRef = useRef(null);
  const [borrowerSearch, setBorrowerSearch] = useState("");
  const [borrowerForm, setBorrowerForm] = useState(emptyBorrower);
  const [transactionForm, setTransactionForm] = useState({ ...emptyTransaction, items: [], issuedBy: "" });
  const [formError, setFormError] = useState("");
  const [clearedItems, setClearedItems] = useState(null);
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

  useEffect(() => {
    if (!clearedItems) return;
    const timer = window.setTimeout(() => setClearedItems(null), 5000);
    return () => window.clearTimeout(timer);
  }, [clearedItems]);

  function addItem(equipmentId) {
    if (transactionForm.items.some((item) => item.equipmentId === equipmentId)) {
      setFormError("This equipment is already selected.");
      return false;
    }
    setFormError("");
    setClearedItems(null);
    setTransactionForm((form) => ({ ...form, items: [...form.items, { equipmentId, quantity: 1 }] }));
    return true;
  }

  function removeItem(index) {
    setTransactionForm((form) => ({ ...form, items: form.items.filter((_, itemIndex) => itemIndex !== index) }));
  }

  function clearItems() {
    if (!transactionForm.items.length || saving) return;
    setClearedItems(transactionForm.items.map((item) => ({ ...item })));
    setTransactionForm((form) => ({ ...form, items: [] }));
    setFormError("");
  }

  function undoClearItems() {
    if (!clearedItems) return;
    setTransactionForm((form) => ({ ...form, items: clearedItems }));
    setClearedItems(null);
  }

  function getQuantityError(item) {
    const quantity = Number(item.quantity);
    if (!/^\d+$/.test(String(item.quantity)) || !Number.isInteger(quantity) || quantity < 1) {
      return "Quantity must be at least 1.";
    }
    const selectedEquipment = equipment.find((equipmentItem) => equipmentItem.id === item.equipmentId);
    const availableStock = Number(selectedEquipment?.availableStock || 0);
    if (quantity > availableStock) return `Only ${availableStock} units are available.`;
    return "";
  }

  async function createTransaction(event) {
    event.preventDefault();
    setFormError("");
    setSaving(true);

    try {
      if (!transactionForm.items.length) {
        throw new Error("Select at least one equipment product.");
      }
      const quantityError = transactionForm.items.map(getQuantityError).find(Boolean);
      if (quantityError) throw new Error(quantityError);
      const items = transactionForm.items.map((item) => ({ equipmentId: item.equipmentId, quantity: Number(item.quantity) }));
      if (items.some((item) => !item.equipmentId)) {
        throw new Error("Select at least one equipment product.");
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

      const createdTransaction = await api("/api/transactions", {
        method: "POST",
        body: JSON.stringify({ items, borrowerId, notes: transactionForm.notes }),
      });
      setTransactionForm({ ...emptyTransaction, items: [], issuedBy: "" });
      setBorrowerForm(emptyBorrower);
      onSaved?.(createdTransaction);
      onClose();
    } catch (error) {
      setFormError(error.message || "Unable to lend equipment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Lend Equipment" subtitle="Choose equipment and borrower information." className="sm:!max-w-[1000px]" onClose={onClose}>
      <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={createTransaction}>
        <div className="span2 grid min-w-0 gap-3 border-b border-[#dce4de] pb-4 sm:col-span-2">
          <EquipmentSearchPicker
            equipment={equipment}
            selectedIds={transactionForm.items.map((item) => item.equipmentId)}
            disabled={saving}
            onSelect={addItem}
          />
          <div className="flex min-h-7 items-center justify-between gap-3">
            <span className="text-[0.68rem] font-extrabold tracking-[0.07em] text-[#5c6c67] uppercase">Selected equipment · {transactionForm.items.length}</span>
            {transactionForm.items.length > 0 && <button type="button" className="rounded-md border-0 bg-transparent px-1.5 py-1 text-xs font-bold text-[#52615c] hover:bg-[#eef3ef] hover:text-[#176453] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#217a67] disabled:cursor-not-allowed disabled:opacity-50" aria-label="Clear all selected equipment" disabled={saving} onClick={clearItems}>Clear all</button>}
          </div>
          {transactionForm.items.length ? (
            <div className={`divide-y divide-[#e1e7e2] ${transactionForm.items.length > 4 ? "max-h-[240px] overflow-y-auto overscroll-contain pr-1" : ""}`}>
              {transactionForm.items.map((item, index) => {
                const selectedEquipment = equipment.find((equipmentItem) => equipmentItem.id === item.equipmentId);
                const quantityError = getQuantityError(item);
                return (
                  <div className="grid min-h-[56px] min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 py-2.5 sm:grid-cols-[minmax(0,1fr)_72px_36px] sm:gap-x-3" key={item.equipmentId}>
                    <div className="col-span-2 min-w-0 sm:col-span-1">
                      <span className="block truncate text-[0.68rem] font-semibold tracking-[0.03em] text-[#7a8883]">{selectedEquipment?.inventoryCode || selectedEquipment?.code || item.equipmentId}</span>
                      <strong className="block truncate text-sm font-semibold text-[#1a2825]">{selectedEquipment?.equipmentName || selectedEquipment?.name || "Equipment"}</strong>
                    </div>
                    <label className="flex items-center gap-2 sm:grid sm:gap-0.5">
                      <span className="text-[0.65rem] font-bold text-[#66746f] sm:sr-only">Qty</span>
                      <input className={`h-9 w-[68px] rounded-lg border bg-white px-2 text-center text-sm font-semibold outline-none focus:ring-3 focus:ring-[#217a6720] ${quantityError ? "border-[#cf5a4d] focus:border-[#b5423c]" : "border-[#cbd6ce] focus:border-[#217a67]"}`} aria-invalid={Boolean(quantityError)} aria-describedby={quantityError ? `quantity-error-${index}` : undefined} inputMode="numeric" min="1" max={selectedEquipment?.availableStock || 1} step="1" type="number" value={item.quantity} onChange={(event) => updateItem(index, "quantity", event.target.value)} required />
                    </label>
                    <button type="button" className="grid h-9 w-9 place-items-center rounded-lg border-0 bg-transparent text-[#7a8883] hover:bg-[#fff1ef] hover:text-[#b5423c] focus-visible:bg-[#fff1ef] focus-visible:text-[#b5423c] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#cf5a4d]" aria-label={`Remove ${selectedEquipment?.equipmentName || "equipment"}`} title="Remove equipment" disabled={saving} onClick={() => removeItem(index)}><Trash2 className="h-4 w-4" /></button>
                    {quantityError && <span className="col-span-2 text-xs font-semibold text-[#b5423c] sm:col-start-2 sm:col-end-4" id={`quantity-error-${index}`}>{quantityError}</span>}
                  </div>
                );
              })}
            </div>
          ) : <p className="m-0 border-t border-[#e1e7e2] pt-3 text-sm text-[#74817c]">No equipment selected. Search above to add equipment.</p>}
        </div>
        <div className="grid gap-4 sm:col-span-2 md:grid-cols-[minmax(0,2fr)_minmax(180px,1fr)]">
          <label className="grid min-w-0 gap-1.5">
            <span className="text-[0.68rem] font-extrabold tracking-[0.05em] text-[#5c6c67] uppercase">Borrower Name, ID or Phone</span>
            <span className="relative block">
              <input ref={borrowerSearchRef} className="min-h-11 w-full rounded-xl border border-[#cbd6ce] bg-[#f9faf8] !py-2 !pr-12 !pl-3 text-base outline-none focus:border-[#217a67] focus:bg-white focus:ring-3 focus:ring-[#217a6720] sm:text-sm" value={borrowerSearch} onChange={(event) => updateBorrowerSearch(event.target.value)} placeholder="Search borrower by name, ID, or phone" required />
              {borrowerSearch && <button type="button" className="absolute top-1/2 right-1.5 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg border-0 bg-transparent text-[#74817c] hover:bg-[#e7efea] hover:text-[#143e34]" onMouseDown={(event) => event.preventDefault()} onClick={() => { updateBorrowerSearch(""); borrowerSearchRef.current?.focus(); }} aria-label="Clear borrower search" title="Clear search"><X className="h-4 w-4" /></button>}
            </span>
          </label>
          <div className="field grid gap-1.5"><span className="text-[0.68rem] font-extrabold tracking-[0.05em] text-[#5c6c67] uppercase">Issued By</span><div className="readonlyField !flex !min-h-11 !items-center !rounded-xl !border-[#dce4de] !bg-[#f1f4f1] !px-3">{user?.name || "Logged-in user"}</div></div>
        </div>
        {matchedBorrower && (
          <div className="grid gap-1 rounded-2xl border border-[#cfe3d8] bg-[#edf7f1] p-3 sm:col-span-2">
            <b>{matchedBorrower.name}</b>
            <span>{matchedBorrower.borrowerId} - {matchedBorrower.phone}</span>
            <p>{matchedBorrower.address || "Previous borrower found."}</p>
          </div>
        )}
        {isNewBorrower && (
          <div className="grid min-w-0 grid-cols-2 gap-3 sm:col-span-2 [&_.field]:min-w-0 [&_.span2]:col-span-2">
            <Field label="Borrower Name" value={borrowerForm.name} onChange={(value) => updateBorrower("name", value)} required />
            <Field label="Code" value={borrowerForm.code} onChange={(value) => updateBorrower("code", value)} />
            <Field label="Phone" value={borrowerForm.phone} onChange={(value) => updateBorrower("phone", value)} required />
            <Field label="Address Line 1" value={borrowerForm.addressLine1} onChange={(value) => updateBorrower("addressLine1", value)} />
            <Field label="Address Line 2" value={borrowerForm.addressLine2} onChange={(value) => updateBorrower("addressLine2", value)} />
            <Field label="City" value={borrowerForm.city} onChange={(value) => updateBorrower("city", value)} />
            <Field label="State" value={borrowerForm.state} onChange={(value) => updateBorrower("state", value)} />
            <Field label="Pincode" value={borrowerForm.pincode} onChange={(value) => updateBorrower("pincode", value)} />
            <TextArea label="Borrower Notes" value={borrowerForm.notes} onChange={(value) => updateBorrower("notes", value)} />
          </div>
        )}
        <TextArea label="Loan Notes · Optional" placeholder="Add any notes about this loan..." value={transactionForm.notes} onChange={(value) => updateTransaction("notes", value)} />
        {formError && <FormAlert>{formError}</FormAlert>}
        <div className="span2 sticky -bottom-4 z-10 -mx-4 mt-1 flex flex-col-reverse gap-2 border-t border-[#dce4de] bg-white px-4 pt-4 pb-[max(0.25rem,env(safe-area-inset-bottom))] sm:col-span-2 sm:-bottom-5 sm:-mx-5 sm:flex-row sm:justify-end sm:px-5 lg:-bottom-6 lg:-mx-6 lg:px-6">
          <button type="button" className="secondaryButton !min-h-11 !justify-center !rounded-xl sm:!w-auto" onClick={onClose}>Cancel</button>
          <LoadingButton className="primaryButton !min-h-11 !justify-center !rounded-xl sm:!w-auto" disabled={!availableEquipment.length} loading={saving}>Lend Equipment</LoadingButton>
        </div>
      </form>
      {clearedItems && (
        <div className="fixed bottom-[max(16px,env(safe-area-inset-bottom))] left-1/2 z-[1300] flex w-[calc(100%-32px)] max-w-md -translate-x-1/2 items-center justify-between gap-4 rounded-xl bg-[#1a2825] px-4 py-3 text-sm text-white shadow-[0_14px_36px_rgba(8,28,22,0.3)]" role="status">
          <span>All selected equipment cleared.</span>
          <button type="button" className="shrink-0 rounded-md border-0 bg-transparent px-2 py-1 font-bold text-[#83d2ba] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" onClick={undoClearItems}>Undo</button>
        </div>
      )}
    </Modal>
  );
}

function EquipmentSearchPicker({ equipment, selectedIds, disabled, onSelect }) {
  const inputRef = useRef(null);
  const wrapperRef = useRef(null);
  const listboxId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const normalizedQuery = query.trim().toLowerCase();
  const results = equipment.filter((item) => {
    if (!normalizedQuery) return true;
    return `${item.inventoryCode || item.code || ""} ${item.equipmentName || item.name || ""}`.toLowerCase().includes(normalizedQuery);
  });

  function isAvailable(item) {
    return String(item.status || "").toLowerCase() === "available" && Number(item.availableStock || 0) > 0;
  }

  function isSelectable(item) {
    return isAvailable(item) && !selectedIds.includes(item.id);
  }

  function firstSelectableIndex(items) {
    return items.findIndex(isSelectable);
  }

  useEffect(() => {
    function closeFromOutside(event) {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", closeFromOutside);
    return () => document.removeEventListener("pointerdown", closeFromOutside);
  }, []);

  function updateSearch(value) {
    const normalizedValue = value.trim().toLowerCase();
    const nextResults = equipment.filter((item) => !normalizedValue || `${item.inventoryCode || item.code || ""} ${item.equipmentName || item.name || ""}`.toLowerCase().includes(normalizedValue));
    setQuery(value);
    setOpen(true);
    setActiveIndex(firstSelectableIndex(nextResults));
  }

  function selectEquipment(item) {
    if (selectedIds.includes(item.id)) {
      onSelect(item.id);
      return;
    }
    if (!isAvailable(item) || !onSelect(item.id)) return;
    setQuery("");
    setOpen(false);
    setActiveIndex(-1);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      setOpen(false);
    });
  }

  function moveActive(direction) {
    if (!results.length) return;
    let nextIndex = activeIndex;
    for (let attempt = 0; attempt < results.length; attempt += 1) {
      nextIndex = (nextIndex + direction + results.length) % results.length;
      if (isSelectable(results[nextIndex])) {
        setActiveIndex(nextIndex);
        return;
      }
    }
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(firstSelectableIndex(results));
      } else {
        moveActive(event.key === "ArrowDown" ? 1 : -1);
      }
    } else if (event.key === "Enter" && open) {
      event.preventDefault();
      if (results[activeIndex]) selectEquipment(results[activeIndex]);
    } else if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  return (
    <div className="relative grid min-w-0 gap-1.5" ref={wrapperRef}>
      <label className="text-[0.68rem] font-extrabold tracking-[0.07em] text-[#5c6c67] uppercase" htmlFor={`${listboxId}-search`}>Search equipment</label>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#74817c]" aria-hidden="true" />
        <input ref={inputRef} id={`${listboxId}-search`} className="min-h-11 w-full rounded-xl border border-[#cbd6ce] bg-[#f9faf8] !py-2 !pr-10 !pl-10 text-base outline-none placeholder:text-[#8b9893] focus:border-[#217a67] focus:bg-white focus:ring-3 focus:ring-[#217a6720] sm:text-sm" role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={listboxId} aria-activedescendant={open && activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined} autoComplete="off" disabled={disabled} placeholder="Search by equipment name or ID" value={query} onChange={(event) => updateSearch(event.target.value)} onClick={() => { setOpen(true); setActiveIndex(firstSelectableIndex(results)); }} onFocus={() => { setOpen(true); setActiveIndex(firstSelectableIndex(results)); }} onKeyDown={handleKeyDown} />
        {query && <button type="button" className="absolute top-1/2 right-1.5 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg border-0 bg-transparent text-[#74817c] hover:bg-[#e7efea] hover:text-[#143e34]" aria-label="Clear equipment search" onMouseDown={(event) => event.preventDefault()} onClick={() => { updateSearch(""); inputRef.current?.focus(); }}><X className="h-4 w-4" /></button>}
      </div>
      {open && (
        <div id={listboxId} className="absolute top-full right-0 left-0 z-30 mt-1.5 max-h-64 overflow-y-auto overscroll-contain rounded-xl border border-[#dce4de] bg-white p-1.5 shadow-[0_14px_36px_rgba(18,45,38,0.16)]" role="listbox" aria-label="Equipment search results">
          {results.length ? results.map((item, index) => {
            const selected = selectedIds.includes(item.id);
            const available = isAvailable(item);
            const selectable = available && !selected;
            return (
              <button type="button" id={`${listboxId}-${index}`} className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border-0 px-3 py-2.5 text-left ${activeIndex === index ? "bg-[#eef5f1]" : "bg-transparent hover:bg-[#f5f8f6]"} ${!available ? "cursor-not-allowed opacity-55" : ""}`} key={item.id} role="option" aria-selected={selected} aria-disabled={!selectable} disabled={!available} onMouseEnter={() => selectable && setActiveIndex(index)} onClick={() => selectEquipment(item)}>
                <span className="min-w-0"><span className="block truncate text-xs font-semibold text-[#74817c]">{item.inventoryCode || item.code || item.id}</span><strong className="block truncate text-sm text-[#1a2825]">{item.equipmentName || item.name || "Equipment"}</strong></span>
                <span className="text-right"><span className="block text-xs font-bold text-[#52615c]">{Number(item.availableStock || 0)} available</span><span className={`block text-[0.68rem] font-bold ${selectable ? "text-[#217a67]" : "text-[#9a554c]"}`}>{selected ? "Selected" : available ? "Available" : "Unavailable"}</span></span>
              </button>
            );
          }) : <p className="m-0 px-3 py-5 text-center text-sm text-[#74817c]">No matching equipment found.</p>}
        </div>
      )}
    </div>
  );
}

export function EquipmentPicker({ label = "Equipment", equipment, selectedId, excludedIds = [], onSelect, className = "" }) {
  const options = equipment
    .filter((item) => !excludedIds.includes(item.id))
    .map((item) => ({
      value: item.id,
      label: item.equipmentName,
      code: item.inventoryCode,
      selectedLabel: `${item.inventoryCode} · ${item.equipmentName}`,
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
