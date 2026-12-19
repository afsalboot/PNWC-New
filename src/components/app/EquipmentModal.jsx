"use client";

import { useState } from "react";
import { api, categories, conditions, emptyEquipment, uploadImage } from "./constants";
import { AsyncForm, Field, LoadingButton, Modal, ModalFooter, TextArea, UploadField } from "./ui";

export function EquipmentModal({ equipment, onClose, onSaved }) {
  const [equipmentForm, setEquipmentForm] = useState({ ...emptyEquipment, ...equipment, name: equipment?.name || equipment?.equipmentName || emptyEquipment.name });
  const [uploading, setUploading] = useState(false);

  function updateEquipment(key, value) {
    setEquipmentForm((form) => ({ ...form, [key]: value }));
  }

  async function uploadEquipmentImage(file) {
    if (!file) return;
    setUploading(true);
    try {
      const image = await uploadImage(file, "equipment");
      updateEquipment("image", image);
    } finally {
      setUploading(false);
    }
  }

  async function createEquipment(event) {
    event.preventDefault();
    const path = equipment?.id ? `/api/equipment/${equipment.id}` : "/api/equipment";
    const method = equipment?.id ? "PATCH" : "POST";
    await api(path, { method, body: JSON.stringify(equipmentForm) });
    setEquipmentForm(emptyEquipment);
    onSaved?.(equipment?.id ? "Equipment updated." : "Equipment added to inventory.");
    onClose();
  }

  return (
    <Modal title={equipment?.id ? "Edit equipment" : "Add equipment"} subtitle={equipment?.id ? equipment.inventoryCode : "Add a new item to the lending inventory."} onClose={onClose}>
      <AsyncForm className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={createEquipment}>
        <Field label="Equipment name" value={equipmentForm.name} onChange={(value) => updateEquipment("name", value)} required placeholder="e.g. Folding wheelchair" />
        <Field label="Code" value={equipmentForm.code} onChange={(value) => updateEquipment("code", value)} hint="Optional. Generated automatically if left empty." />
        <Field label="Category" value={equipmentForm.category} onChange={(value) => updateEquipment("category", value)} options={categories} />
        <Field label="Condition" value={equipmentForm.condition} onChange={(value) => updateEquipment("condition", value)} options={conditions} />
        <Field label="Total stock" type="number" min="0" value={equipmentForm.totalStock} onChange={(value) => updateEquipment("totalStock", value)} />
        <Field label="Available stock" type="number" min="0" value={equipmentForm.availableStock} onChange={(value) => updateEquipment("availableStock", value)} />
        <Field label="Status" value={equipmentForm.status} onChange={(value) => updateEquipment("status", value)} options={["Available", "Rented", "Maintenance"]} className="col-span-full sm:col-span-1" />
        <UploadField label="Photo" value={equipmentForm.image} onChange={(value) => updateEquipment("image", value)} onUpload={uploadEquipmentImage} uploading={uploading} />
        <TextArea label="Description" value={equipmentForm.description} onChange={(value) => updateEquipment("description", value)} placeholder="Model, accessories, storage notes…" />
        <ModalFooter>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <LoadingButton disabled={uploading} loading={uploading ? true : undefined}>{equipment?.id ? "Save changes" : "Add equipment"}</LoadingButton>
        </ModalFooter>
      </AsyncForm>
    </Modal>
  );
}
