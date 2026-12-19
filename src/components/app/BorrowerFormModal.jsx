"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, TriangleAlert } from "lucide-react";
import { api } from "./constants";
import { AsyncForm, Field, LoadingButton, Modal, ModalFooter, TextArea } from "./ui";

const borrowerKeys = ["name", "phone", "alternatePhone", "addressLine1", "addressLine2", "city", "state", "pincode", "code", "emergencyContact", "notes"];
const extraKeys = ["code", "emergencyContact", "notes"];

/** Form values for a borrower; every field is a string. */
export function borrowerDraft(borrower = {}) {
  const draft = Object.fromEntries(borrowerKeys.map((key) => [key, String((key === "code" ? borrower.code || borrower.borrowerId : borrower[key]) ?? "")]));
  // Older records keep the whole address in one string: start from it so saving doesn't clear it.
  const hasParts = ["addressLine1", "addressLine2", "city", "state", "pincode"].some((key) => draft[key]);
  if (!hasParts && borrower.address) draft.addressLine1 = borrower.address;
  return draft;
}

/**
 * What to send to the API: trimmed fields only. The combined `address` is
 * left out so the server rebuilds it from the lines (sending the old one
 * kept showing the old address after an edit).
 */
export function borrowerPayload(draft) {
  const payload = Object.fromEntries(borrowerKeys.map((key) => [key, String(draft[key] ?? "").trim()]));
  if (!payload.code) delete payload.code; // the server creates one
  return payload;
}

function phoneDigits(phone) {
  return String(phone || "").replace(/\D/g, "").slice(-10);
}

/** Another borrower with the same phone number (last 10 digits), if any. */
export function findPhoneMatch(borrowers = [], phone, exceptId) {
  const digits = phoneDigits(phone);
  if (digits.length < 10) return null;
  return borrowers.find((borrower) => borrower.id !== exceptId && phoneDigits(borrower.phone) === digits) || null;
}

/**
 * Borrower fields shared by the borrower form and the lend flow.
 * `compact` shows only what's needed to lend (name, phone, address, city, pincode).
 */
export function BorrowerFields({ value, onChange, borrowers, exceptId, compact = false, autoFocusName = false, onUseExisting }) {
  const match = findPhoneMatch(borrowers, value.phone, exceptId);
  const set = (key) => (next) => onChange(key, next);
  return (
    <>
      <Field label="Full name" value={value.name} onChange={set("name")} required minLength={2} maxLength={120} autoComplete="off" autoFocus={autoFocusName} className="col-span-full" />
      <Field label="Phone" type="tel" value={value.phone} onChange={set("phone")} required minLength={5} maxLength={24} autoComplete="off" placeholder="10-digit mobile number" autoFocus={!autoFocusName && Boolean(value.name) && !value.phone} className={compact ? "col-span-full" : ""} />
      {!compact && <Field label="Alternate phone" type="tel" value={value.alternatePhone} onChange={set("alternatePhone")} maxLength={24} autoComplete="off" hint="Optional" />}
      {match && <DuplicateNotice match={match} action={onUseExisting && <button type="button" className="font-semibold text-amber-950 underline underline-offset-2" onClick={() => onUseExisting(match.id)}>Lend to {match.name} instead</button>} />}
      <Field label="House name and street" value={value.addressLine1} onChange={set("addressLine1")} maxLength={200} autoComplete="off" className="col-span-full" />
      <Field label="Area or landmark" value={value.addressLine2} onChange={set("addressLine2")} maxLength={200} autoComplete="off" className="col-span-full" />
      <Field label="City or town" value={value.city} onChange={set("city")} maxLength={100} autoComplete="off" />
      <Field label="Pincode" inputMode="numeric" value={value.pincode} onChange={(next) => onChange("pincode", next.replace(/[^\d\s]/g, ""))} maxLength={16} autoComplete="off" />
      {!compact && <Field label="State" value={value.state} onChange={set("state")} maxLength={100} autoComplete="off" />}
    </>
  );
}

/** Add a borrower (no `borrower`) or edit one. `onSaved(message, savedBorrower)`. */
export function BorrowerFormModal({ borrower, borrowers = [], onClose, onSaved }) {
  const editing = Boolean(borrower?.id);
  const [draft, setDraft] = useState(() => borrowerDraft(borrower));
  const [moreOpen, setMoreOpen] = useState(() => editing && extraKeys.some((key) => draft[key] && key !== "code"));
  const moreRef = useRef(null);
  const contactId = useId();
  const addressId = useId();

  function update(key, value) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function toggleMore() {
    const opening = !moreOpen;
    setMoreOpen(opening);
    if (opening) requestAnimationFrame(() => moreRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function save(event) {
    event.preventDefault();
    const saved = await api(editing ? `/api/borrowers/${borrower.id}` : "/api/borrowers", { method: editing ? "PATCH" : "POST", body: JSON.stringify(borrowerPayload(draft)) });
    await onSaved?.(editing ? "Borrower updated." : `${saved.name} added as a borrower.`, saved);
    onClose();
  }

  return (
    <Modal title={editing ? "Edit borrower" : "Add borrower"} subtitle={editing ? [borrower.name, borrower.code || borrower.borrowerId].filter(Boolean).join(" · ") : "Someone who can borrow equipment."} size="md" onClose={onClose}>
      <AsyncForm className="grid grid-cols-1 gap-6" onSubmit={save}>
        <FormSection id={contactId} title="Contact">
          <BorrowerContact draft={draft} update={update} borrowers={borrowers} exceptId={borrower?.id} autoFocusName={!editing} />
        </FormSection>
        <FormSection id={addressId} title="Address">
          <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-4">
            <Field label="House name and street" value={draft.addressLine1} onChange={(value) => update("addressLine1", value)} maxLength={200} autoComplete="off" className="col-span-full" />
            <Field label="Area or landmark" value={draft.addressLine2} onChange={(value) => update("addressLine2", value)} maxLength={200} autoComplete="off" className="col-span-full" />
            <Field label="City or town" value={draft.city} onChange={(value) => update("city", value)} maxLength={100} autoComplete="off" />
            <Field label="Pincode" inputMode="numeric" value={draft.pincode} onChange={(value) => update("pincode", value.replace(/[^\d\s]/g, ""))} maxLength={16} autoComplete="off" />
            <Field label="State" value={draft.state} onChange={(value) => update("state", value)} maxLength={100} autoComplete="off" className="col-span-full sm:col-span-1" />
          </div>
        </FormSection>

        <section ref={moreRef} className="grid scroll-mt-4 gap-4 rounded-card border border-line">
          <button type="button" className="flex min-h-14 w-full items-center justify-between gap-3 rounded-card px-4 text-left hover:bg-subtle" aria-expanded={moreOpen} onClick={toggleMore}>
            <span className="grid">
              <span className="text-[0.9375rem] font-semibold text-ink">More details</span>
              <span className="text-xs text-muted">Borrower ID, emergency contact and notes. All optional.</span>
            </span>
            <ChevronDown className={`size-5 shrink-0 text-muted transition-transform ${moreOpen ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
          {moreOpen && (
            <div className="grid gap-4 px-4 pb-4 sm:grid-cols-2">
              <Field label="Borrower ID" value={draft.code} onChange={(value) => update("code", value)} maxLength={64} pattern="[A-Za-z0-9][A-Za-z0-9._\-]*" title="Letters, numbers, dots, dashes or underscores, with no spaces" placeholder={editing ? "" : "Created for you if empty"} hint="Letters, numbers, dots and dashes." />
              <Field label="Emergency contact" value={draft.emergencyContact} onChange={(value) => update("emergencyContact", value)} maxLength={120} placeholder="Name and phone" />
              <TextArea label="Notes" value={draft.notes} onChange={(value) => update("notes", value)} placeholder="Care needs, directions, anything the team should know…" />
            </div>
          )}
        </section>

        <ModalFooter>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <LoadingButton>{editing ? "Save changes" : "Add borrower"}</LoadingButton>
        </ModalFooter>
      </AsyncForm>
    </Modal>
  );
}

function BorrowerContact({ draft, update, borrowers, exceptId, autoFocusName }) {
  const match = findPhoneMatch(borrowers, draft.phone, exceptId);
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Field label="Full name" value={draft.name} onChange={(value) => update("name", value)} required minLength={2} maxLength={120} autoComplete="off" autoFocus={autoFocusName} className="col-span-full" />
      <Field label="Phone" type="tel" value={draft.phone} onChange={(value) => update("phone", value)} required minLength={5} maxLength={24} autoComplete="off" placeholder="10-digit mobile number" />
      <Field label="Alternate phone" type="tel" value={draft.alternatePhone} onChange={(value) => update("alternatePhone", value)} maxLength={24} autoComplete="off" hint="Optional" />
      {match && <DuplicateNotice match={match} />}
    </div>
  );
}

function DuplicateNotice({ match, action }) {
  return (
    <div className="col-span-full flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-900" role="status">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p className="m-0 min-w-0">
        <b className="font-semibold">{match.name}</b> ({match.code || match.borrowerId}) already uses this number.{" "}
        {action || <Link href={`/borrowers/${match.id}`} className="font-semibold text-amber-950 underline underline-offset-2">View borrower</Link>}
      </p>
    </div>
  );
}

function FormSection({ id, title, children }) {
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
