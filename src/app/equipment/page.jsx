"use client";

import { useState } from "react";
import { Boxes, Plus, Upload } from "lucide-react";
import { BulkEquipmentModal } from "@/components/app/BulkEquipmentModal";
import { EquipmentModal } from "@/components/app/EquipmentModal";
import { api, conditions, filterRows, categories } from "@/components/app/constants";
import { AppLayout, ConfirmationDialog, DataPanel, Field, Pill, RecordActions } from "@/components/app/ui";
import { usePnwcData } from "@/components/app/usePnwcData";

export default function EquipmentPage() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ category: "", status: "", condition: "" });
  const [equipmentModalOpen, setEquipmentModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState(null);
  const [deletingEquipment, setDeletingEquipment] = useState(null);
  const { loading, message, setMessage, equipment, loadData } = usePnwcData();
  const visibleEquipment = filterRows(equipment, search, ["inventoryCode", "equipmentName", "category", "status", "condition"])
    .filter((item) => matchesValue(item.category, filters.category))
    .filter((item) => matchesValue(item.status, filters.status))
    .filter((item) => matchesValue(item.condition, filters.condition));

  async function refreshAfterSave(successMessage) {
    setMessage(successMessage);
    await loadData();
  }

  async function deleteEquipment() {
    if (!deletingEquipment) return;
    await api(`/api/equipment/${deletingEquipment.id}`, { method: "DELETE" });
    setDeletingEquipment(null);
    setMessage("Equipment deleted.");
    await loadData();
  }

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <AppLayout activeView="Equipment" search={search} onSearch={setSearch} loading={loading} message={message}>
      <div className="actionHeader !block">
        <div className="actionHeaderActions !grid !w-full !grid-cols-2 !gap-2 sm:!ml-auto sm:!flex sm:!w-auto">
          <button className="secondaryButton !min-w-0 !px-2 sm:!px-4" onClick={() => setBulkModalOpen(true)}><Upload /> <span>Bulk Add</span></button>
          <button className="primaryButton !min-w-0 !px-2 sm:!px-4" onClick={() => setEquipmentModalOpen(true)}><Plus /> <span>Add Equipment</span></button>
        </div>
      </div>
      <section className="glass filterPanel compactFilterPanel !grid !grid-cols-1 !gap-3 !rounded-2xl !p-3 sm:!grid-cols-2 sm:!p-4 xl:!grid-cols-4">
        <Field label="Category" value={filters.category} onChange={(value) => updateFilter("category", value)} options={["", ...categories]} />
        <Field label="Status" value={filters.status} onChange={(value) => updateFilter("status", value)} options={["", "Available", "Rented", "Maintenance"]} />
        <Field label="Condition" value={filters.condition} onChange={(value) => updateFilter("condition", value)} options={["", ...conditions]} />
        <button type="button" className="secondaryButton !w-full" onClick={() => setFilters({ category: "", status: "", condition: "" })}>Clear</button>
      </section>
      <DataPanel contentClassName="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" empty="Your inventory shelf is ready. Add the first equipment item to begin lending.">
        {visibleEquipment.map((equipment) => (
          <article className="relative grid min-w-0 gap-4 rounded-[18px] border border-[#dce4de] bg-[#fbfcfa] p-4 transition hover:-translate-y-0.5 hover:border-[#bad2c7] hover:shadow-[0_14px_32px_rgba(24,48,41,0.09)]" key={equipment.id}>
            <div className="flex min-w-0 items-start gap-3">
              {equipment.image ? (
                <img className="h-12 w-12 shrink-0 rounded-2xl border border-[#dce4de] object-cover" src={equipment.image} alt="" />
              ) : (
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#e6f1eb] text-lg text-[#217a67]">
                  <Boxes />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <span className="block truncate text-[0.67rem] font-extrabold tracking-[0.09em] text-[#217a67] uppercase">{equipment.inventoryCode}</span>
                <b className="mt-1 block truncate text-base text-[#1a2825]">{equipment.equipmentName}</b>
                <span className="block truncate text-xs text-[#74817c]">{equipment.category}</span>
              </div>
              <RecordActions
                viewHref={`/equipment/${equipment.id}`}
                onEdit={() => setEditingEquipment(equipment)}
                onDelete={() => setDeletingEquipment(equipment)}
              />
            </div>
            <div className="grid grid-cols-[1fr_auto] items-end gap-3 rounded-2xl border border-[#e3e9e4] bg-white px-3.5 py-3">
              <div>
                <span className="block text-xs text-[#74817c]">Available stock</span>
                <strong className="mt-0.5 block text-lg text-[#1a2825]">{equipment.availableStock} <small className="text-xs font-semibold text-[#74817c]">of {equipment.totalStock}</small></strong>
              </div>
              <Pill>{equipment.status}</Pill>
            </div>
            <div className="border-t border-[#e3e9e4] pt-3 text-xs font-semibold text-[#52615c]">Condition: {equipment.condition || "Not recorded"}</div>
          </article>
        ))}
      </DataPanel>

      {deletingEquipment && (
        <ConfirmationDialog
          eyebrow="Equipment module"
          title="Delete equipment?"
          message="This will remove the item and its inventory details."
          details={deletingEquipment.equipmentName}
          confirmLabel="Delete Equipment"
          onCancel={() => setDeletingEquipment(null)}
          onConfirm={deleteEquipment}
        />
      )}
      {bulkModalOpen && <BulkEquipmentModal onClose={() => setBulkModalOpen(false)} onSaved={refreshAfterSave} />}
      {equipmentModalOpen && <EquipmentModal onClose={() => setEquipmentModalOpen(false)} onSaved={refreshAfterSave} />}
      {editingEquipment && <EquipmentModal equipment={editingEquipment} onClose={() => setEditingEquipment(null)} onSaved={refreshAfterSave} />}
    </AppLayout>
  );
}

function matchesValue(value, filter) {
  return !filter || String(value || "") === filter;
}
