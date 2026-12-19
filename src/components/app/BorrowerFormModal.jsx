"use client";

import { AsyncForm, Field, LoadingButton, Modal, ModalFooter, TextArea } from "./ui";

/** Edit form for an existing borrower. `onChange(key, value)` updates the draft. */
export function BorrowerFormModal({ borrower, onChange, onClose, onSubmit }) {
  return (
    <Modal title="Edit borrower" subtitle={borrower.borrowerId || borrower.code} onClose={onClose}>
      <AsyncForm className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
        <Field label="Full name" value={borrower.name} onChange={(value) => onChange("name", value)} required />
        <Field label="Code" value={borrower.code} onChange={(value) => onChange("code", value)} />
        <Field label="Phone" type="tel" value={borrower.phone} onChange={(value) => onChange("phone", value)} required />
        <Field label="Alternate phone" type="tel" value={borrower.alternatePhone || ""} onChange={(value) => onChange("alternatePhone", value)} />
        <Field label="Address line 1" value={borrower.addressLine1 || ""} onChange={(value) => onChange("addressLine1", value)} />
        <Field label="Address line 2" value={borrower.addressLine2 || ""} onChange={(value) => onChange("addressLine2", value)} />
        <Field label="City" value={borrower.city || ""} onChange={(value) => onChange("city", value)} />
        <Field label="State" value={borrower.state || ""} onChange={(value) => onChange("state", value)} />
        <Field label="Pincode" inputMode="numeric" value={borrower.pincode || ""} onChange={(value) => onChange("pincode", value)} />
        <Field label="Emergency contact" value={borrower.emergencyContact || ""} onChange={(value) => onChange("emergencyContact", value)} />
        <TextArea label="Notes" value={borrower.notes || ""} onChange={(value) => onChange("notes", value)} />
        <ModalFooter>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <LoadingButton>Save changes</LoadingButton>
        </ModalFooter>
      </AsyncForm>
    </Modal>
  );
}
