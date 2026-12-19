"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Boxes, Check, Minus, PackageOpen, Plus, Search, Trash2, UserRoundCheck, UserRoundPlus, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api, emptyBorrower, emptyTransaction, thumbnailUrl } from "./constants";
import { Dropdown, Field, FormAlert, LoadingButton, Modal, ModalFooter, ReadOnlyField, TextArea } from "./ui";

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

  const totalUnits = transactionForm.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

  return (
    <Modal title="Lend equipment" subtitle="Pick the items, then who is borrowing them." size="xl" onClose={onClose}>
      <form className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6" onSubmit={createTransaction}>
        <section className="grid min-w-0 content-start gap-3" aria-labelledby="issue-step-items">
          <StepHeading id="issue-step-items" step={1} title="Equipment" detail={transactionForm.items.length ? `${transactionForm.items.length} ${transactionForm.items.length === 1 ? "item" : "items"} · ${totalUnits} ${totalUnits === 1 ? "unit" : "units"}` : "Search and add items"} />
          <EquipmentSearchPicker
            equipment={equipment}
            selectedIds={transactionForm.items.map((item) => item.equipmentId)}
            disabled={saving}
            onSelect={addItem}
          />
          {transactionForm.items.length ? (
            <div className="grid gap-2">
              <ul className={`m-0 grid list-none gap-2 p-0 ${transactionForm.items.length > 4 ? "max-h-[280px] overflow-y-auto overscroll-contain pr-1" : ""}`}>
                {transactionForm.items.map((item, index) => {
                  const selectedEquipment = equipment.find((equipmentItem) => equipmentItem.id === item.equipmentId);
                  const quantityError = getQuantityError(item);
                  return (
                    <li className={`grid min-w-0 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 rounded-xl border px-3 py-2.5 ${quantityError ? "border-rose-200 bg-rose-50/50" : "border-line bg-subtle"}`} key={item.equipmentId}>
                      <div className="min-w-0">
                        <strong className="block truncate text-sm font-semibold text-ink">{selectedEquipment?.equipmentName || selectedEquipment?.name || "Equipment"}</strong>
                        <span className="block truncate text-xs text-muted">{selectedEquipment?.inventoryCode || selectedEquipment?.code || item.equipmentId} · {Number(selectedEquipment?.availableStock || 0)} available</span>
                      </div>
                      <QuantityStepper
                        value={item.quantity}
                        max={Number(selectedEquipment?.availableStock || 1)}
                        invalid={Boolean(quantityError)}
                        describedBy={quantityError ? `quantity-error-${index}` : undefined}
                        label={`Quantity for ${selectedEquipment?.equipmentName || "equipment"}`}
                        disabled={saving}
                        onChange={(value) => updateItem(index, "quantity", value)}
                      />
                      <button type="button" className="btn btn-ghost btn-icon btn-sm text-muted hover:bg-rose-50 hover:text-rose-700" aria-label={`Remove ${selectedEquipment?.equipmentName || "equipment"}`} disabled={saving} onClick={() => removeItem(index)}><Trash2 /></button>
                      {quantityError && <span className="col-span-full text-xs font-medium text-rose-700" id={`quantity-error-${index}`}>{quantityError}</span>}
                    </li>
                  );
                })}
              </ul>
              <button type="button" className="btn btn-ghost btn-sm justify-self-end" disabled={saving} onClick={clearItems}>Clear all</button>
            </div>
          ) : (
            <div className="grid place-items-center gap-1 rounded-xl border border-dashed border-line-strong bg-subtle px-4 py-6 text-center">
              <Boxes className="size-5 text-faint" aria-hidden="true" />
              <p className="m-0 text-sm text-muted">{availableEquipment.length ? "No equipment selected yet." : "No equipment is available to lend right now."}</p>
            </div>
          )}
        </section>

        <section className="grid min-w-0 content-start gap-3 border-t border-line pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6" aria-labelledby="issue-step-borrower">
          <StepHeading id="issue-step-borrower" step={2} title="Borrower" detail={matchedBorrower ? "Existing borrower" : isNewBorrower ? "New borrower" : "Search by name, ID or phone"} />
          <label className="relative block">
            <span className="sr-only">Borrower name, ID or phone</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-faint" aria-hidden="true" />
            <input ref={borrowerSearchRef} className="input pr-10 pl-10" value={borrowerSearch} onChange={(event) => updateBorrowerSearch(event.target.value)} placeholder="Name, borrower ID or phone" autoComplete="off" required />
            {borrowerSearch && (
              <button type="button" className="btn btn-ghost btn-icon btn-sm absolute top-1/2 right-1 size-9 min-h-9 -translate-y-1/2" onMouseDown={(event) => event.preventDefault()} onClick={() => { updateBorrowerSearch(""); borrowerSearchRef.current?.focus(); }} aria-label="Clear borrower search"><X /></button>
            )}
          </label>

          {matchedBorrower && (
            <div className="flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface text-brand-700"><UserRoundCheck className="size-[18px]" aria-hidden="true" /></span>
              <div className="min-w-0">
                <b className="block truncate text-sm font-semibold text-ink">{matchedBorrower.name}</b>
                <span className="block truncate text-xs text-brand-800">{[matchedBorrower.borrowerId, matchedBorrower.phone].filter(Boolean).join(" · ")}</span>
                {matchedBorrower.address && <p className="m-0 mt-1 line-clamp-2 text-xs text-muted">{matchedBorrower.address}</p>}
              </div>
            </div>
          )}

          {isNewBorrower && (
            <div className="grid min-w-0 grid-cols-1 gap-3 rounded-xl border border-line p-3 sm:grid-cols-2 sm:p-4">
              <p className="col-span-full m-0 flex items-center gap-2 text-sm font-medium text-ink"><UserRoundPlus className="size-4 text-brand-600" aria-hidden="true" />No match found — add a new borrower</p>
              <Field label="Full name" value={borrowerForm.name} onChange={(value) => updateBorrower("name", value)} required autoComplete="off" />
              <Field label="Phone" type="tel" value={borrowerForm.phone} onChange={(value) => updateBorrower("phone", value)} required autoComplete="off" />
              <Field label="Code" value={borrowerForm.code} onChange={(value) => updateBorrower("code", value)} />
              <Field label="Address line 1" value={borrowerForm.addressLine1} onChange={(value) => updateBorrower("addressLine1", value)} />
              <Field label="Address line 2" value={borrowerForm.addressLine2} onChange={(value) => updateBorrower("addressLine2", value)} />
              <Field label="City" value={borrowerForm.city} onChange={(value) => updateBorrower("city", value)} />
              <Field label="State" value={borrowerForm.state} onChange={(value) => updateBorrower("state", value)} />
              <Field label="Pincode" inputMode="numeric" value={borrowerForm.pincode} onChange={(value) => updateBorrower("pincode", value)} />
              <TextArea label="Borrower notes" value={borrowerForm.notes} onChange={(value) => updateBorrower("notes", value)} />
            </div>
          )}

          <ReadOnlyField label="Issued by">{user?.name || "Signed-in user"}</ReadOnlyField>
          <TextArea label="Loan notes (optional)" placeholder="Anything the team should know about this loan…" value={transactionForm.notes} onChange={(value) => updateTransaction("notes", value)} />
        </section>

        {formError && <FormAlert>{formError}</FormAlert>}
        <ModalFooter>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <LoadingButton disabled={!availableEquipment.length} loading={saving}><PackageOpen /><span>Lend equipment</span></LoadingButton>
        </ModalFooter>
      </form>
      {clearedItems && (
        <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-[1300] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-4 rounded-xl bg-ink px-4 py-3 text-sm text-white shadow-overlay animate-pop-in" role="status">
          <span>Selected equipment cleared.</span>
          <button type="button" className="shrink-0 rounded-md px-2 py-1 font-semibold text-brand-200 hover:bg-white/10" onClick={undoClearItems}>Undo</button>
        </div>
      )}
    </Modal>
  );
}

function StepHeading({ id, step, title, detail }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-900 text-xs font-bold text-white" aria-hidden="true">{step}</span>
      <div className="min-w-0">
        <h3 id={id} className="m-0 text-[0.9375rem] font-semibold text-ink">{title}</h3>
        <p className="m-0 truncate text-xs text-muted">{detail}</p>
      </div>
    </div>
  );
}

/** − [n] + control; big touch targets, still allows typing. */
function QuantityStepper({ value, max, invalid, describedBy, label, disabled, onChange }) {
  const numeric = Number(value) || 0;
  return (
    <div className={`flex h-10 items-center overflow-hidden rounded-xl border bg-surface ${invalid ? "border-rose-300" : "border-line-strong"}`}>
      <button type="button" className="grid h-full w-9 place-items-center text-muted hover:bg-subtle disabled:opacity-40" aria-label="Decrease quantity" disabled={disabled || numeric <= 1} onClick={() => onChange(String(Math.max(1, numeric - 1)))}><Minus className="size-4" /></button>
      <input className="h-full w-10 border-x border-line bg-transparent text-center text-sm font-semibold text-ink outline-none" aria-label={label} aria-invalid={invalid} aria-describedby={describedBy} inputMode="numeric" min="1" max={max} step="1" type="number" value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} required />
      <button type="button" className="grid h-full w-9 place-items-center text-muted hover:bg-subtle disabled:opacity-40" aria-label="Increase quantity" disabled={disabled || numeric >= max} onClick={() => onChange(String(numeric + 1))}><Plus className="size-4" /></button>
    </div>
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
      <label className="sr-only" htmlFor={`${listboxId}-search`}>Search equipment</label>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-faint" aria-hidden="true" />
        <input ref={inputRef} id={`${listboxId}-search`} className="input pr-10 pl-10" role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={listboxId} aria-activedescendant={open && activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined} autoComplete="off" disabled={disabled} placeholder="Search equipment by name or code" value={query} onChange={(event) => updateSearch(event.target.value)} onClick={() => { setOpen(true); setActiveIndex(firstSelectableIndex(results)); }} onFocus={() => { setOpen(true); setActiveIndex(firstSelectableIndex(results)); }} onKeyDown={handleKeyDown} />
        {query && <button type="button" className="btn btn-ghost btn-icon btn-sm absolute top-1/2 right-1 size-9 min-h-9 -translate-y-1/2" aria-label="Clear equipment search" onMouseDown={(event) => event.preventDefault()} onClick={() => { updateSearch(""); inputRef.current?.focus(); }}><X /></button>}
      </div>
      {open && (
        <div id={listboxId} className="absolute top-full right-0 left-0 z-30 mt-1.5 max-h-72 overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface p-1.5 shadow-raised animate-pop-in" role="listbox" aria-label="Equipment search results">
          {results.length ? results.map((item, index) => {
            const selected = selectedIds.includes(item.id);
            const available = isAvailable(item);
            const selectable = available && !selected;
            return (
              <button type="button" id={`${listboxId}-${index}`} className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-left ${activeIndex === index ? "bg-subtle" : "hover:bg-subtle"} ${!available ? "cursor-not-allowed opacity-50" : ""}`} key={item.id} role="option" aria-selected={selected} aria-disabled={!selectable} disabled={!available} onMouseEnter={() => selectable && setActiveIndex(index)} onClick={() => selectEquipment(item)}>
                <EquipmentThumb image={item.image} selected={selected} />
                <span className="min-w-0 flex-1"><strong className="block truncate text-sm font-semibold text-ink">{item.equipmentName || item.name || "Equipment"}</strong><span className="block truncate text-xs text-muted">{item.inventoryCode || item.code || item.id}</span></span>
                <span className={`shrink-0 text-right text-xs font-medium ${selected ? "text-brand-700" : available ? "text-ink-soft" : "text-rose-700"}`}>{selected ? "Added" : available ? `${Number(item.availableStock || 0)} available` : "Unavailable"}</span>
              </button>
            );
          }) : <p className="m-0 px-3 py-6 text-center text-sm text-muted">No matching equipment.</p>}
        </div>
      )}
    </div>
  );
}

/** Product photo for a search result, or a box icon when it has none. */
function EquipmentThumb({ image, selected }) {
  const [failed, setFailed] = useState(false);
  const showImage = image && !failed;
  return (
    <span className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-brand-50 text-brand-700">
      {showImage
        ? <img className="size-full object-cover" src={thumbnailUrl(image, 44)} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
        : !selected && <Boxes className="size-4" aria-hidden="true" />}
      {selected && (
        <span className={`absolute inset-0 grid place-items-center ${showImage ? "bg-brand-900/55 text-white" : ""}`}>
          <Check className="size-4" aria-hidden="true" />
        </span>
      )}
    </span>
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
      <span className="label">{label}</span>
      <Dropdown value={selectedId} options={options} onChange={onSelect} placeholder="Select equipment" searchable searchPlaceholder="Search equipment or code" ariaLabel={label} />
    </div>
  );
}
