"use client";

import { useId, useRef, useState } from "react";
import { Camera, ChevronDown, ImagePlus, LoaderCircle, RefreshCw, Trash2 } from "lucide-react";
import { api, categories, conditions, emptyEquipment, uploadImage } from "./constants";
import { AsyncForm, ChoiceField, Field, FieldShell, LoadingButton, Modal, ModalFooter, StepperField, TextArea } from "./ui";

const tones = {
  good: "border-emerald-500 bg-emerald-50 text-emerald-800",
  warn: "border-amber-500 bg-amber-50 text-amber-900",
  bad: "border-rose-500 bg-rose-50 text-rose-800",
};
const conditionTones = { Excellent: tones.good, Fair: tones.warn, "Repair Needed": tones.bad };
const conditionOptions = conditions.map((value) => ({ value, label: value, tone: conditionTones[value] }));
const statusOptions = [
  { value: "Available", label: "Available", tone: tones.good },
  { value: "Rented", label: "Lent out" },
  { value: "Maintenance", label: "In maintenance", tone: tones.warn },
];
const extraFields = ["code", "model", "serialNumber", "location", "donorName", "donationDate", "description"];

function formFrom(equipment) {
  if (!equipment) return { ...emptyEquipment, model: "", serialNumber: "", location: "", donorName: "", donationDate: "" };
  return {
    name: equipment.name || equipment.equipmentName || "",
    code: equipment.code || equipment.inventoryCode || "",
    category: equipment.category || "",
    totalStock: String(equipment.totalStock ?? 1),
    availableStock: String(equipment.availableStock ?? 0),
    condition: equipment.condition || "Good",
    status: equipment.status || "Available",
    image: equipment.image || "",
    model: equipment.model || "",
    serialNumber: equipment.serialNumber || "",
    location: equipment.location || "",
    donorName: equipment.donorName || "",
    donationDate: equipment.donationDate ? String(equipment.donationDate).slice(0, 10) : "",
    description: equipment.description || "",
  };
}

export function EquipmentModal({ equipment, onClose, onSaved }) {
  const editing = Boolean(equipment?.id);
  const [form, setForm] = useState(() => formFrom(equipment));
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [moreOpen, setMoreOpen] = useState(() => editing && extraFields.some((key) => form[key]));
  const moreRef = useRef(null);
  // Keep an older or imported category selectable even if it's not in the list.
  const categoryOptions = form.category && !categories.includes(form.category) ? [form.category, ...categories] : categories;

  function toggleMore() {
    const opening = !moreOpen;
    setMoreOpen(opening);
    if (opening) requestAnimationFrame(() => moreRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  const total = Number(form.totalStock) || 0;
  const available = Number(form.availableStock) || 0;
  const lentOut = Math.max(total - available, 0);
  const stockError = editing && available > total ? "Can't be more than the units in stock." : "";

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  // On a new item every unit starts available, so keep the two in step.
  function updateTotal(value) {
    setForm((current) => ({ ...current, totalStock: value, ...(editing ? {} : { availableStock: value }) }));
  }

  async function uploadPhoto(file) {
    if (!file) return;
    setPhotoError("");
    setUploading(true);
    try {
      update("image", await uploadImage(file, "equipment"));
    } catch (error) {
      setPhotoError(error.message || "Couldn't upload that photo. Try again.");
    } finally {
      setUploading(false);
    }
  }

  async function save(event) {
    event.preventDefault();
    if (stockError) throw new Error("Available units can't be more than the units in stock.");
    const payload = {
      name: form.name.trim(),
      category: form.category,
      totalStock: total,
      availableStock: editing ? available : total,
      condition: form.condition,
      image: form.image,
      model: form.model.trim(),
      serialNumber: form.serialNumber.trim(),
      location: form.location.trim(),
      donorName: form.donorName.trim(),
      donationDate: form.donationDate,
      description: form.description.trim(),
      ...(form.code.trim() ? { code: form.code.trim() } : {}), // empty: the server creates one
      ...(editing ? { status: form.status } : {}),
    };
    await api(editing ? `/api/equipment/${equipment.id}` : "/api/equipment", { method: editing ? "PATCH" : "POST", body: JSON.stringify(payload) });
    onSaved?.(editing ? "Equipment updated." : "Equipment added to inventory.");
    onClose();
  }

  return (
    <Modal title={editing ? "Edit equipment" : "Add equipment"} subtitle={editing ? `${equipment.equipmentName || equipment.name} · ${equipment.inventoryCode || equipment.code}` : "Add an item people can borrow."} onClose={onClose}>
      <AsyncForm className="grid grid-cols-1 gap-6" onSubmit={save}>
        <FormSection title="Item">
          <div className="grid gap-4 sm:grid-cols-[148px_minmax(0,1fr)] sm:items-start">
            <PhotoPicker value={form.image} uploading={uploading} error={photoError} onPick={uploadPhoto} onRemove={() => update("image", "")} />
            <div className="grid content-start gap-4">
              <Field label="Equipment name" value={form.name} onChange={(value) => update("name", value)} required minLength={2} maxLength={160} placeholder="e.g. Folding wheelchair" />
              <Field label="Category" value={form.category} onChange={(value) => update("category", value)} options={categoryOptions} required />
            </div>
          </div>
        </FormSection>

        <FormSection title="Stock and condition">
          <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-4">
            <StepperField label="Units in stock" value={form.totalStock} onChange={updateTotal} min={1} hint={editing ? undefined : "All start as available to lend."} className={editing ? "" : "col-span-full"} />
            {editing && (
              <StepperField label="Available now" value={form.availableStock} onChange={(value) => update("availableStock", value)} min={0} max={total || 0} error={stockError} hint={lentOut ? `${lentOut} lent out or set aside.` : "Every unit is here."} />
            )}
          </div>
          <ChoiceField label="Condition" value={form.condition} options={conditionOptions} onChange={(value) => update("condition", value)} />
          {editing && <ChoiceField label="Status" value={form.status} options={statusOptions} onChange={(value) => update("status", value)} hint="Use “In maintenance” to stop this item being lent." />}
        </FormSection>

        <section ref={moreRef} className="grid scroll-mt-4 gap-4 rounded-card border border-line">
          <button type="button" className="flex min-h-14 w-full items-center justify-between gap-3 rounded-card px-4 text-left hover:bg-subtle" aria-expanded={moreOpen} onClick={toggleMore}>
            <span className="grid">
              <span className="text-[0.9375rem] font-semibold text-ink">More details</span>
              <span className="text-xs text-muted">Code, model, serial number, location, donor and notes. All optional.</span>
            </span>
            <ChevronDown className={`size-5 shrink-0 text-muted transition-transform ${moreOpen ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
          {moreOpen && (
            <div className="grid gap-4 px-4 pb-4 sm:grid-cols-2">
              <Field label="Inventory code" value={form.code} onChange={(value) => update("code", value)} maxLength={64} pattern="[A-Za-z0-9][A-Za-z0-9._\-]*" title="Letters, numbers, dots, dashes or underscores, with no spaces" placeholder={editing ? "" : "Created for you if empty"} hint="Letters, numbers, dots and dashes." />
              <Field label="Model" value={form.model} onChange={(value) => update("model", value)} maxLength={120} placeholder="e.g. Karma KM-2500" />
              <Field label="Serial number" value={form.serialNumber} onChange={(value) => update("serialNumber", value)} maxLength={120} />
              <Field label="Storage location" value={form.location} onChange={(value) => update("location", value)} maxLength={160} placeholder="e.g. Store room 2, shelf B" />
              <Field label="Donated by" value={form.donorName} onChange={(value) => update("donorName", value)} maxLength={160} />
              <Field label="Donation date" type="date" value={form.donationDate} onChange={(value) => update("donationDate", value)} maxDate={new Date().toISOString().slice(0, 10)} />
              <TextArea label="Notes" value={form.description} onChange={(value) => update("description", value)} placeholder="Accessories, care instructions, anything the team should know…" />
            </div>
          )}
        </section>

        <ModalFooter>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <LoadingButton disabled={uploading || Boolean(stockError)}>{editing ? "Save changes" : "Add equipment"}</LoadingButton>
        </ModalFooter>
      </AsyncForm>
    </Modal>
  );
}

function FormSection({ title, children }) {
  const id = useId();
  return (
    <section className="grid gap-4" aria-labelledby={id}>
      <h3 id={id} className="m-0 flex items-center gap-2 text-[0.9375rem] font-semibold text-ink">
        <span className="h-4 w-1 rounded-full bg-accent-500" aria-hidden="true" />
        {title}
      </h3>
      {children}
    </section>
  );
}

/** Square photo tile: tap to add, then replace or remove. */
function PhotoPicker({ value, uploading, error, onPick, onRemove }) {
  const inputRef = useRef(null);
  const choose = () => inputRef.current?.click();
  return (
    <FieldShell label="Photo" error={error} className="justify-items-start">
      <div className="flex items-center gap-4 sm:grid sm:gap-2">
        <button type="button" className={`group relative grid size-28 shrink-0 place-items-center overflow-hidden rounded-card border sm:size-[148px] ${value ? "border-line" : "border-dashed border-line-strong bg-subtle hover:border-brand-300 hover:bg-brand-50"}`} onClick={choose} disabled={uploading} aria-label={value ? "Replace photo" : "Add photo"}>
          {value ? (
            <>
              <img src={value} alt="" className="size-full object-cover" />
              <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-brand-950/60 py-1.5 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 max-md:hidden">
                <RefreshCw className="size-3.5" aria-hidden="true" />Replace
              </span>
            </>
          ) : (
            <span className="grid justify-items-center gap-1.5 px-2 text-center text-brand-700">
              <Camera className="size-7" aria-hidden="true" />
              <span className="text-xs font-semibold">Add photo</span>
            </span>
          )}
          {uploading && (
            <span className="absolute inset-0 grid place-items-center bg-surface/80 text-brand-800">
              <LoaderCircle className="size-6 animate-spin" aria-label="Uploading photo" />
            </span>
          )}
        </button>
        <div className="grid gap-1 sm:flex sm:w-[148px] sm:justify-center">
          {value ? (
            <>
              <button type="button" className="btn btn-ghost btn-sm justify-start sm:hidden" onClick={choose} disabled={uploading}><ImagePlus /><span>Replace</span></button>
              <button type="button" className="btn btn-ghost btn-sm justify-start text-rose-700 hover:bg-rose-50" onClick={onRemove} disabled={uploading}><Trash2 /><span>Remove</span></button>
            </>
          ) : (
            <p className="m-0 max-w-48 text-xs text-muted sm:text-center">{uploading ? "Uploading…" : "A clear photo helps the team find the right item."}</p>
          )}
        </div>
      </div>
      <input ref={inputRef} className="sr-only" type="file" accept="image/*" tabIndex={-1} disabled={uploading} onChange={(event) => { onPick(event.target.files?.[0]); event.target.value = ""; }} />
    </FieldShell>
  );
}

