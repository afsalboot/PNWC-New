"use client";

import { useParams } from "next/navigation";
import { AppLayout, DetailGrid, DetailPage } from "@/components/app/ui";
import { usePnwcData } from "@/components/app/usePnwcData";

export default function EquipmentDetailsPage() {
  const params = useParams();
  const { loading, message, equipment } = usePnwcData();
  const selectedEquipment = equipment.find((row) => row.id === params.id || row.inventoryCode === params.id || row.code === params.id);

  return (
    <AppLayout activeView="Equipment" loading={loading} message={message}>
      {selectedEquipment ? (
        <DetailPage eyebrow="Equipment module" title="Product details" recordId={selectedEquipment.inventoryCode} status={selectedEquipment.status}>
            <div className="equipmentDetailHero !rounded-[22px] !border-slate-200/90 !bg-white !p-4 !shadow-none sm:!p-5 lg:!p-6">
              <div className="equipmentDetailImage">
                {selectedEquipment.image ? <img src={selectedEquipment.image} alt="" /> : <span>Product</span>}
              </div>
              <div><span>{selectedEquipment.category}</span><strong>{selectedEquipment.equipmentName}</strong><small>{selectedEquipment.description || "Ready for hospital lending."}</small></div>
            </div>
            <div className="equipmentStockSummary !grid !grid-cols-2 !gap-3 sm:!grid-cols-3 sm:!gap-4">
              <div className="!rounded-2xl !border-slate-200/90 !bg-white !p-4 !shadow-none sm:!p-5"><b>{selectedEquipment.availableStock}</b><span>Available</span></div>
              <div className="!rounded-2xl !border-slate-200/90 !bg-white !p-4 !shadow-none sm:!p-5"><b>{selectedEquipment.totalStock}</b><span>Total stock</span></div>
              <div className="!col-span-2 !rounded-2xl !border-slate-200/90 !bg-white !p-4 !shadow-none sm:!col-span-1 sm:!p-5"><b>{selectedEquipment.condition}</b><span>Condition</span></div>
            </div>
            <DetailGrid title="Equipment information" eyebrow="Details"
              rows={[
                ["Location", selectedEquipment.location],
                ["Model", selectedEquipment.model],
                ["Serial Number", selectedEquipment.serialNumber],
                ["Donor", selectedEquipment.donorName],
                ["Description", selectedEquipment.description],
              ]}
            />
        </DetailPage>
      ) : <section className="glass panel"><p className="emptyText">Equipment not found.</p></section>}
    </AppLayout>
  );
}
