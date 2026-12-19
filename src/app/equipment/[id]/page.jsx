"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Boxes, Info } from "lucide-react";
import { api } from "@/components/app/constants";
import { EquipmentModal } from "@/components/app/EquipmentModal";
import { AppLayout, ConfirmationDialog, DetailGrid, DetailPage, EmptyState, RecordActions, StatTile } from "@/components/app/ui";
import { usePnwcData } from "@/components/app/usePnwcData";

export default function EquipmentDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { loading, message, setMessage, equipment, loadData } = usePnwcData(["equipment"]);
  const selectedEquipment = equipment.find((row) => row.id === params.id || row.inventoryCode === params.id || row.code === params.id);

  async function deleteEquipment() {
    await api(`/api/equipment/${selectedEquipment.id}`, { method: "DELETE" });
    setDeleting(false);
    router.push("/equipment");
  }

  return (
    <AppLayout activeView="Equipment" title="Equipment" description="Stock, condition and details for this item." loading={loading} message={message}>
      {selectedEquipment ? (
        <DetailPage
          eyebrow={selectedEquipment.category}
          title={selectedEquipment.equipmentName}
          recordId={selectedEquipment.inventoryCode}
          status={selectedEquipment.status}
          backHref="/equipment"
          backLabel="All equipment"
          actions={<RecordActions label={`Actions for ${selectedEquipment.equipmentName}`} onEdit={() => setEditing(true)} onDelete={() => setDeleting(true)} />}
        >
          <div className="grid gap-4 md:grid-cols-[minmax(220px,320px)_minmax(0,1fr)] lg:gap-5">
            <div className="card grid aspect-square place-items-center overflow-hidden bg-subtle md:aspect-auto md:min-h-64">
              {selectedEquipment.image ? (
                <img src={selectedEquipment.image} alt={selectedEquipment.equipmentName} className="size-full object-cover" />
              ) : (
                <span className="grid justify-items-center gap-2 text-faint">
                  <Boxes className="size-10" aria-hidden="true" />
                  <span className="text-sm">No photo</span>
                </span>
              )}
            </div>
            <div className="grid content-start gap-4 lg:gap-5">
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                <StatTile label="Available" value={selectedEquipment.availableStock} />
                <StatTile label="Total stock" value={selectedEquipment.totalStock} />
                <StatTile label="Condition" value={<span className="text-lg sm:text-xl">{selectedEquipment.condition || "—"}</span>} />
              </div>
              <DetailGrid
                icon={Info}
                title="Equipment information"
                rows={[
                  ["Category", selectedEquipment.category],
                  ["Location", selectedEquipment.location],
                  ["Model", selectedEquipment.model],
                  ["Serial number", selectedEquipment.serialNumber],
                  ["Donor", selectedEquipment.donorName],
                  ["Description", selectedEquipment.description],
                ]}
              />
            </div>
          </div>
        </DetailPage>
      ) : <EmptyState title="Equipment not found" message="It may have been deleted." action={<Link className="btn btn-secondary" href="/equipment">Back to equipment</Link>} />}

      {editing && (
        <EquipmentModal
          equipment={selectedEquipment}
          onClose={() => setEditing(false)}
          onSaved={async (successMessage) => {
            setMessage(successMessage);
            await loadData();
          }}
        />
      )}
      {deleting && (
        <ConfirmationDialog
          title="Delete equipment?"
          message="This removes the item and its inventory details."
          details={selectedEquipment?.equipmentName}
          confirmLabel="Delete"
          onCancel={() => setDeleting(false)}
          onConfirm={deleteEquipment}
        />
      )}
    </AppLayout>
  );
}
