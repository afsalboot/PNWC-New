"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, Boxes, Check, Minus, PackageOpen, Plus, Search, Trash2, UserRoundPlus, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api, emptyBorrower, thumbnailUrl } from "./constants";
import { Avatar } from "./navigation";
import { Dropdown, Field, FormAlert, LoadingButton, Modal, ModalFooter, TextArea } from "./ui";

export function IssueModal({ borrowers, equipment, onClose, onSaved }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [notes, setNotes] = useState("");
  const [borrowerId, setBorrowerId] = useState("");
  const [newBorrower, setNewBorrower] = useState(null); // form values while adding a borrower
  const [createdBorrower, setCreatedBorrower] = useState(null); // added here, before the list reloads
  const [formError, setFormError] = useState("");
  const [clearedItems, setClearedItems] = useState(null);
  const [saving, setSaving] = useState(false);
  const availableEquipment = equipment.filter((item) => item.status === "Available" && Number(item.availableStock || 0) > 0);
  const selectedBorrower = borrowers.find((borrower) => borrower.id === borrowerId) || (createdBorrower?.id === borrowerId ? createdBorrower : null);
  const totalUnits = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

  useEffect(() => {
    if (!clearedItems) return;
    const timer = window.setTimeout(() => setClearedItems(null), 5000);
    return () => window.clearTimeout(timer);
  }, [clearedItems]);

  function findEquipment(id) {
    return equipment.find((item) => item.id === id);
  }

  function addItem(equipmentId) {
    if (items.some((item) => item.equipmentId === equipmentId)) {
      setFormError("This equipment is already selected.");
      return false;
    }
    setFormError("");
    setClearedItems(null);
    setItems((current) => [...current, { equipmentId, quantity: 1 }]);
    return true;
  }

  function updateQuantity(index, quantity) {
    setFormError("");
    setItems((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, quantity } : item));
  }

  function removeItem(index) {
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  function clearItems() {
    if (!items.length || saving) return;
    setClearedItems(items.map((item) => ({ ...item })));
    setItems([]);
    setFormError("");
  }

  function undoClearItems() {
    if (!clearedItems) return;
    setItems(clearedItems);
    setClearedItems(null);
  }

  function getQuantityError(item) {
    const quantity = Number(item.quantity);
    if (!/^\d+$/.test(String(item.quantity)) || quantity < 1) return "Quantity must be at least 1.";
    const available = Number(findEquipment(item.equipmentId)?.availableStock || 0);
    if (quantity > available) return `Only ${available} ${available === 1 ? "unit is" : "units are"} available.`;
    return "";
  }

  function chooseBorrower(id) {
    setFormError("");
    setNewBorrower(null);
    setBorrowerId(id);
  }

  // Start a new borrower from whatever was typed: digits go to phone, words to name.
  function startNewBorrower(query = "") {
    setFormError("");
    setBorrowerId("");
    const value = query.trim();
    setNewBorrower({ ...emptyBorrower, ...(/^[+\d]/.test(value) ? { phone: value } : { name: value }) });
  }

  async function lend(event) {
    event.preventDefault();
    setFormError("");
    try {
      if (!items.length) throw new Error("Add at least one item to lend.");
      const quantityError = items.map(getQuantityError).find(Boolean);
      if (quantityError) throw new Error(quantityError);
      for (const item of items) {
        if (!availableEquipment.some((available) => available.id === item.equipmentId)) {
          throw new Error(`${findEquipment(item.equipmentId)?.equipmentName || "An item"} is no longer available.`);
        }
      }
      if (!selectedBorrower && !newBorrower) throw new Error("Choose who is borrowing the equipment.");

      setSaving(true);
      let id = selectedBorrower?.id;
      if (!id) {
        const created = await api("/api/borrowers", { method: "POST", body: JSON.stringify(trimValues(newBorrower)) });
        // If lending fails below, keep the new borrower selected instead of creating them twice.
        id = created.id;
        setCreatedBorrower(created);
        setNewBorrower(null);
        setBorrowerId(id);
      }
      const transaction = await api("/api/transactions", {
        method: "POST",
        body: JSON.stringify({ items: items.map((item) => ({ equipmentId: item.equipmentId, quantity: Number(item.quantity) })), borrowerId: id, notes: notes.trim() }),
      });
      onSaved?.(transaction);
      onClose();
    } catch (error) {
      setFormError(error.message || "Couldn't lend the equipment. Try again.");
    } finally {
      setSaving(false);
    }
  }

  const borrowerName = selectedBorrower?.name || newBorrower?.name?.trim();
  const borrowerReady = Boolean(selectedBorrower || (newBorrower?.name?.trim() && newBorrower?.phone?.trim()));
  const ready = items.length > 0 && borrowerReady;

  return (
    <Modal title="Lend equipment" subtitle="Choose the items, then who is borrowing them." size="xl" onClose={onClose}>
      <form className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-x-8" onSubmit={lend}>
        <section className="grid min-w-0 content-start gap-3" aria-labelledby="issue-step-items">
          <StepHeading id="issue-step-items" step={1} done={items.length > 0} title="Equipment" detail={items.length ? `${items.length} ${items.length === 1 ? "item" : "items"} · ${totalUnits} ${totalUnits === 1 ? "unit" : "units"}` : "Search and add items"} />
          <EquipmentSearchPicker equipment={equipment} selectedIds={items.map((item) => item.equipmentId)} disabled={saving} onSelect={addItem} />
          {items.length ? (
            <div className="grid gap-2">
              <ul className={`m-0 grid list-none gap-2 p-0 ${items.length > 4 ? "max-h-[320px] overflow-y-auto overscroll-contain pr-1" : ""}`}>
                {items.map((item, index) => {
                  const product = findEquipment(item.equipmentId);
                  const name = product?.equipmentName || product?.name || "Equipment";
                  const quantityError = getQuantityError(item);
                  return (
                    <li className={`grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-xl border p-2.5 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto] ${quantityError ? "border-rose-200 bg-rose-50/60" : "border-line bg-surface"}`} key={item.equipmentId}>
                      <EquipmentThumb image={product?.image} />
                      <div className="min-w-0">
                        <strong className="block truncate text-sm font-semibold text-ink">{name}</strong>
                        <span className="block truncate text-xs text-muted">{product?.inventoryCode || product?.code} · {Number(product?.availableStock || 0)} available</span>
                      </div>
                      <div className="order-last col-span-full flex items-center justify-between gap-3 pl-14 sm:order-none sm:col-span-1 sm:pl-0">
                        <span className="text-xs font-medium text-muted sm:sr-only">Quantity</span>
                        <QuantityStepper value={item.quantity} max={Number(product?.availableStock || 1)} invalid={Boolean(quantityError)} describedBy={quantityError ? `quantity-error-${index}` : undefined} label={`Quantity of ${name}`} disabled={saving} onChange={(value) => updateQuantity(index, value)} />
                      </div>
                      <button type="button" className="btn btn-ghost btn-icon btn-sm text-muted hover:bg-rose-50 hover:text-rose-700" aria-label={`Remove ${name}`} disabled={saving} onClick={() => removeItem(index)}><Trash2 /></button>
                      {quantityError && <span className="order-last col-span-full text-xs font-medium text-rose-700" id={`quantity-error-${index}`}>{quantityError}</span>}
                    </li>
                  );
                })}
              </ul>
              <button type="button" className="btn btn-ghost btn-sm justify-self-end text-muted" disabled={saving} onClick={clearItems}>Clear all</button>
            </div>
          ) : (
            <div className="grid place-items-center gap-1 rounded-xl border border-dashed border-line-strong bg-subtle px-4 py-7 text-center">
              <Boxes className="size-6 text-faint" aria-hidden="true" />
              <p className="m-0 text-sm text-muted">{availableEquipment.length ? "Search above to add items." : "No equipment is available to lend right now."}</p>
            </div>
          )}
        </section>

        <section className="grid min-w-0 content-start gap-3 border-t border-line pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8" aria-labelledby="issue-step-borrower">
          <StepHeading id="issue-step-borrower" step={2} done={borrowerReady} title="Borrower" detail={selectedBorrower ? "Existing borrower" : newBorrower ? "New borrower" : "Search by name, phone or ID"} />
          {selectedBorrower ? (
            <SelectedBorrower borrower={selectedBorrower} disabled={saving} onChange={() => setBorrowerId("")} />
          ) : newBorrower ? (
            <NewBorrowerForm value={newBorrower} disabled={saving} onChange={(key, value) => setNewBorrower((current) => ({ ...current, [key]: value }))} onCancel={() => setNewBorrower(null)} />
          ) : (
            <BorrowerSearchPicker borrowers={borrowers} disabled={saving} onSelect={chooseBorrower} onCreate={startNewBorrower} />
          )}
          <TextArea label="Loan notes (optional)" placeholder="Anything the team should know about this loan…" value={notes} onChange={setNotes} />
        </section>

        <div className={`col-span-full flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm ${ready ? "bg-brand-50 text-brand-900" : "bg-subtle text-muted"}`} aria-live="polite">
          <PackageOpen className={`size-5 shrink-0 ${ready ? "text-brand-700" : "text-faint"}`} aria-hidden="true" />
          <p className="m-0 min-w-0">
            {ready ? (
              <><b className="font-semibold">{totalUnits} {totalUnits === 1 ? "unit" : "units"}</b> to <b className="font-semibold">{borrowerName}</b>, issued by {user?.name || "you"}.</>
            ) : !items.length && !borrowerName ? "Add equipment and choose a borrower." : !items.length ? "Add the equipment to lend." : newBorrower ? "Add the new borrower’s name and phone." : "Choose who is borrowing it."}
          </p>
        </div>

        {formError && <FormAlert>{formError}</FormAlert>}
        <ModalFooter>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <LoadingButton disabled={!availableEquipment.length} loading={saving}><PackageOpen /><span>Lend equipment</span></LoadingButton>
        </ModalFooter>
      </form>
      {clearedItems && (
        <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-[1300] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-4 rounded-xl bg-ink px-4 py-3 text-sm text-white shadow-overlay animate-pop-in" role="status">
          <span>Items cleared.</span>
          <button type="button" className="shrink-0 rounded-md px-2 py-1 font-semibold text-brand-200 hover:bg-white/10" onClick={undoClearItems}>Undo</button>
        </div>
      )}
    </Modal>
  );
}

function trimValues(values) {
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, typeof value === "string" ? value.trim() : value]));
}

function matchesBorrower(borrower, query) {
  const digits = query.replace(/\D/g, "");
  return borrower.name?.toLowerCase().includes(query)
    || borrower.code?.toLowerCase().includes(query)
    || (digits.length >= 3 && borrower.phone?.replace(/\D/g, "").includes(digits));
}

/** Search existing borrowers and pick one, or start adding a new one. */
function BorrowerSearchPicker({ borrowers, disabled, onSelect, onCreate }) {
  const inputRef = useRef(null);
  const wrapperRef = useRef(null);
  const listboxId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const normalized = query.trim().toLowerCase();
  // Names that start with the search come first; without a search, the newest.
  const results = normalized
    ? borrowers.filter((borrower) => matchesBorrower(borrower, normalized))
      .sort((a, b) => Number(!a.name?.toLowerCase().startsWith(normalized)) - Number(!b.name?.toLowerCase().startsWith(normalized)))
      .slice(0, 8)
    : borrowers.slice(0, 5);
  const optionCount = results.length + 1; // last option: add a new borrower

  useEffect(() => {
    function closeFromOutside(event) {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", closeFromOutside);
    return () => document.removeEventListener("pointerdown", closeFromOutside);
  }, []);

  function choose(index) {
    if (index < results.length) onSelect(results[index].id);
    else onCreate(query);
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) setOpen(true);
      else setActiveIndex((index) => (index + (event.key === "ArrowDown" ? 1 : -1) + optionCount) % optionCount);
    } else if (event.key === "Enter" && open) {
      event.preventDefault();
      choose(activeIndex);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="relative grid min-w-0" ref={wrapperRef}>
      <label className="sr-only" htmlFor={`${listboxId}-search`}>Search borrowers</label>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-faint" aria-hidden="true" />
        <input ref={inputRef} id={`${listboxId}-search`} className="input pr-10 pl-10" role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={listboxId} aria-activedescendant={open ? `${listboxId}-${activeIndex}` : undefined} autoComplete="off" disabled={disabled} placeholder="Name, phone or borrower ID" value={query}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); setActiveIndex(0); }}
          onClick={() => setOpen(true)} onFocus={() => setOpen(true)} onKeyDown={handleKeyDown} />
        {query && <button type="button" className="btn btn-ghost btn-icon btn-sm absolute top-1/2 right-1 size-9 min-h-9 -translate-y-1/2" aria-label="Clear borrower search" onMouseDown={(event) => event.preventDefault()} onClick={() => { setQuery(""); setActiveIndex(0); inputRef.current?.focus(); }}><X /></button>}
      </div>
      {open && (
        <div id={listboxId} className="absolute top-full right-0 left-0 z-30 mt-1.5 max-h-80 overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface p-1.5 shadow-raised animate-pop-in" role="listbox" aria-label="Borrowers">
          {!normalized && results.length > 0 && <p className="m-0 px-3 pt-1.5 pb-1 text-xs font-medium text-faint">Recently added</p>}
          {results.map((borrower, index) => (
            <button type="button" id={`${listboxId}-${index}`} key={borrower.id} role="option" aria-selected={activeIndex === index} className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-left ${activeIndex === index ? "bg-subtle" : "hover:bg-subtle"}`} onMouseEnter={() => setActiveIndex(index)} onClick={() => choose(index)}>
              <Avatar user={borrower} className="size-9 rounded-full text-xs" />
              <span className="min-w-0 flex-1">
                <strong className="block truncate text-sm font-semibold text-ink">{borrower.name}</strong>
                <span className="block truncate text-xs text-muted">{[borrower.phone, borrower.code].filter(Boolean).join(" · ")}</span>
              </span>
            </button>
          ))}
          {normalized && !results.length && <p className="m-0 px-3 pt-3 pb-2 text-sm text-muted">No borrower matches “{query.trim()}”.</p>}
          <button type="button" id={`${listboxId}-${results.length}`} role="option" aria-selected={activeIndex === results.length} className={`mt-1 flex min-h-12 w-full items-center gap-3 rounded-xl border-t border-line px-3 py-2 text-left text-brand-800 ${activeIndex === results.length ? "bg-brand-50" : "hover:bg-brand-50"}`} onMouseEnter={() => setActiveIndex(results.length)} onClick={() => choose(results.length)}>
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-100"><UserRoundPlus className="size-4" aria-hidden="true" /></span>
            <span className="min-w-0 truncate text-sm font-semibold">{normalized ? `Add “${query.trim()}” as a new borrower` : "Add a new borrower"}</span>
          </button>
        </div>
      )}
    </div>
  );
}

function SelectedBorrower({ borrower, disabled, onChange }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50/70 p-3">
      <Avatar user={borrower} className="size-11 rounded-full text-sm" />
      <div className="min-w-0 flex-1">
        <b className="block truncate text-[0.9375rem] font-semibold text-ink">{borrower.name}</b>
        <span className="block truncate text-xs text-brand-800">{[borrower.phone, borrower.code].filter(Boolean).join(" · ")}</span>
        {borrower.address && <p className="m-0 mt-1 line-clamp-2 text-xs text-muted">{borrower.address}</p>}
      </div>
      <button type="button" className="btn btn-secondary btn-sm shrink-0" disabled={disabled} onClick={onChange}>Change</button>
    </div>
  );
}

function NewBorrowerForm({ value, disabled, onChange, onCancel }) {
  return (
    <div className="grid min-w-0 gap-4 rounded-xl border border-line p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="m-0 flex items-center gap-2 text-sm font-semibold text-ink"><UserRoundPlus className="size-4 text-brand-600" aria-hidden="true" />New borrower</p>
        <button type="button" className="btn btn-ghost btn-sm -my-1 -mr-1.5 text-muted" disabled={disabled} onClick={onCancel}><ArrowLeft /><span>Search instead</span></button>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Full name" value={value.name} onChange={(next) => onChange("name", next)} required minLength={2} maxLength={120} autoComplete="off" autoFocus={!value.name} />
        <Field label="Phone" type="tel" value={value.phone} onChange={(next) => onChange("phone", next)} required minLength={5} maxLength={24} autoComplete="off" autoFocus={Boolean(value.name) && !value.phone} />
        <Field label="Address" value={value.addressLine1} onChange={(next) => onChange("addressLine1", next)} placeholder="House name, street" maxLength={200} className="col-span-full" />
        <Field label="Area or landmark" value={value.addressLine2} onChange={(next) => onChange("addressLine2", next)} maxLength={200} className="col-span-full" />
        <Field label="City" value={value.city} onChange={(next) => onChange("city", next)} maxLength={100} />
        <Field label="Pincode" inputMode="numeric" value={value.pincode} onChange={(next) => onChange("pincode", next)} maxLength={16} />
      </div>
    </div>
  );
}

function StepHeading({ id, step, done, title, detail }) {
  return (
    <div className="flex items-center gap-3">
      <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold text-white transition-colors ${done ? "bg-emerald-600" : "bg-brand-900"}`} aria-hidden="true">{done ? <Check className="size-4" /> : step}</span>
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
