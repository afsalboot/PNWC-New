"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Boxes, Plus, Upload } from "lucide-react";
import { BulkEquipmentModal } from "@/components/app/BulkEquipmentModal";
import { EquipmentModal } from "@/components/app/EquipmentModal";
import { api, conditions, filterRows, categories } from "@/components/app/constants";
import { AppLayout, ConfirmationDialog, DataPanel, Field, FilterBar, Pill, RecordActions } from "@/components/app/ui";
import { usePnwcData } from "@/components/app/usePnwcData";

const emptyFilters = { category: "", status: "", condition: "" };

export default function EquipmentPage() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(emptyFilters);
  const [equipmentModalOpen, setEquipmentModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState(null);
  const [deletingEquipment, setDeletingEquipment] = useState(null);
  const { loading, message, setMessage, equipment, loadData } = usePnwcData(["equipment"]);
  const visibleEquipment = filterRows(equipment, search, ["inventoryCode", "equipmentName", "category", "status", "condition"])
    .filter((item) => matchesValue(item.category, filters.category))
    .filter((item) => matchesValue(item.status, filters.status))
    .filter((item) => matchesValue(item.condition, filters.condition));
  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  // Deep links: /equipment?add=1 and /equipment?bulk=1 (used by the dashboard and old routes).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has("add") && !params.has("bulk")) return;
    const timer = window.setTimeout(() => {
      if (params.has("add")) setEquipmentModalOpen(true);
      if (params.has("bulk")) setBulkModalOpen(true);
      window.history.replaceState(null, "", "/equipment");
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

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
    <AppLayout
      activeView="Equipment"
      search={search}
      onSearch={setSearch}
      loading={loading}
      message={message}
      actions={(
        <>
          <button type="button" className="btn btn-secondary" onClick={() => setBulkModalOpen(true)}><Upload /><span>Bulk add</span></button>
          <button type="button" className="btn btn-primary" onClick={() => setEquipmentModalOpen(true)}><Plus /><span>Add equipment</span></button>
        </>
      )}
    >
      <FilterBar activeCount={activeFilterCount} onClear={() => setFilters(emptyFilters)}>
        <Field label="Category" value={filters.category} onChange={(value) => updateFilter("category", value)} options={["", ...categories]} emptyLabel="All categories" />
        <Field label="Status" value={filters.status} onChange={(value) => updateFilter("status", value)} options={["", "Available", "Rented", "Maintenance"]} emptyLabel="All statuses" />
        <Field label="Condition" value={filters.condition} onChange={(value) => updateFilter("condition", value)} options={["", ...conditions]} emptyLabel="Any condition" />
      </FilterBar>

      <DataPanel
        title="Inventory"
        count={visibleEquipment.length}
        contentClassName="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
        emptyTitle={equipment.length ? "No matching equipment" : "Your inventory is empty"}
        empty={equipment.length ? "Try a different search or clear the filters." : "Add the first item to begin lending."}
      >
        {visibleEquipment.map((item) => (
          <EquipmentCard
            key={item.id}
            item={item}
            onEdit={() => setEditingEquipment(item)}
            onDelete={() => setDeletingEquipment(item)}
          />
        ))}
      </DataPanel>

      {deletingEquipment && (
        <ConfirmationDialog
          title="Delete equipment?"
          message="This removes the item and its inventory details."
          details={deletingEquipment.equipmentName}
          confirmLabel="Delete"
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

function EquipmentCard({ item, onEdit, onDelete }) {
  const total = Number(item.totalStock || 0);
  const available = Number(item.availableStock || 0);
  const percent = total ? Math.round((available / total) * 100) : 0;

  return (
    <article className="group relative flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-surface p-4 transition-[border-color,box-shadow] hover:border-brand-200 hover:shadow-card">
      <div className="flex min-w-0 items-start gap-3">
        {item.image ? (
          <img className="size-14 shrink-0 rounded-xl border border-line object-cover" src={item.image} alt="" />
        ) : (
          <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <Boxes className="size-6" aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <span className="block truncate font-mono text-xs font-medium text-brand-700">{item.inventoryCode}</span>
          <Link href={`/equipment/${item.id}`} className="mt-0.5 block truncate text-base font-semibold text-ink no-underline after:absolute after:inset-0 after:rounded-2xl hover:text-brand-800">
            {item.equipmentName}
          </Link>
          <span className="block truncate text-xs text-muted">{item.category}</span>
        </div>
        <div className="relative z-10 -mt-1 -mr-1.5">
          <RecordActions viewHref={`/equipment/${item.id}`} onEdit={onEdit} onDelete={onDelete} label={`Actions for ${item.equipmentName}`} />
        </div>
      </div>

      <div className="mt-auto grid gap-2">
        <div className="flex items-end justify-between gap-3">
          <div>
            <span className="block text-xs text-muted">Available</span>
            <strong className="text-lg font-semibold text-ink">{available}<span className="text-sm font-normal text-muted"> / {total}</span></strong>
          </div>
          <Pill>{item.status}</Pill>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
          <span className={`block h-full rounded-full ${percent > 30 ? "bg-emerald-500" : percent > 0 ? "bg-amber-500" : "bg-rose-500"}`} style={{ width: `${percent}%` }} />
        </div>
        <span className="text-xs text-muted">Condition: <b className="font-medium text-ink-soft">{item.condition || "Not recorded"}</b></span>
      </div>
    </article>
  );
}

function matchesValue(value, filter) {
  return !filter || String(value || "") === filter;
}
