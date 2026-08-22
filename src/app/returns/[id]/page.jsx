"use client";

import { useParams } from "next/navigation";
import { formatDate } from "@/components/app/constants";
import { AppLayout, DetailGrid, DetailPage } from "@/components/app/ui";
import { usePnwcData } from "@/components/app/usePnwcData";

export default function ReturnDetailsPage() {
  const params = useParams();
  const { loading, message, transactions } = usePnwcData();
  const transaction = transactions.find((row) => (
    ["Returned", "Partial"].includes(row.status) && (row.id === params.id || row.transactionId === params.id || row.code === params.id)
  ));

  return (
    <AppLayout activeView="Returns" loading={loading} message={message}>
      {transaction ? (
        <DetailPage eyebrow="Return module" title="Return details" recordId={transaction.transactionId} status={transaction.status}>
            <section className="returnDetailHero !grid !grid-cols-1 !gap-3 sm:!grid-cols-2 sm:!gap-4">
              <div className="!rounded-2xl !border-slate-200/90 !bg-white !p-4 sm:!p-5"><span>Borrower</span><strong>{transaction.borrowerName}</strong></div>
              <div className="!rounded-2xl !border-slate-200/90 !bg-white !p-4 sm:!p-5"><span>Received by</span><strong>{transaction.receivedBy || "Account"}</strong></div>
            </section>
            <section className="transactionProducts !gap-3 !rounded-[22px] !border-slate-200/90 !bg-white !p-4 sm:!p-5 lg:!p-6">
              <div className="transactionProductsHeader"><div><span>Returned products</span><small>Products and quantities received</small></div><b>{getReturnedItems(transaction).length} product{getReturnedItems(transaction).length === 1 ? "" : "s"}</b></div>
              <div className="transactionProductList">
                {getReturnedItems(transaction).map((item) => <div className="transactionProductRow !rounded-xl !border-slate-200/90 !bg-slate-50/60 !px-3 !py-3" key={item.equipmentId}><div><strong>{item.equipmentName}</strong><span>{item.inventoryCode}</span></div><b>x{item.quantity}</b></div>)}
              </div>
            </section>
            <DetailGrid title="Return information" eyebrow="Details"
              rows={[
                ["Returned", formatDate(transaction.returnDate)],
                ["Received By", transaction.receivedBy],
                ["Return Condition", transaction.returnCondition],
                ["Issued", formatDate(transaction.transactionDate)],
              ]}
            />
            {transaction.returnEvents?.length > 1 && <section className="returnEventHistory !rounded-[22px] !border !border-slate-200/90 !bg-white !p-4 sm:!p-5 lg:!p-6"><h2>Return timeline</h2>{transaction.returnEvents.map((event, index) => <div className="!rounded-xl !border-l-0 !bg-slate-50/60 !px-3 !py-3" key={`${transaction.id}-${index}`}><b>{formatDate(event.returnDate)}</b><span>{event.receivedBy || "Account"} received {event.items?.length || 0} product line(s)</span></div>)}</section>}
        </DetailPage>
      ) : <section className="glass panel"><p className="emptyText">Return not found.</p></section>}
    </AppLayout>
  );
}

function getReturnedItems(transaction) {
  if (transaction.returnedItems?.length) {
    const itemMap = new Map((transaction.items || []).map((item) => [item.equipmentId, item]));
    return transaction.returnedItems.map((item) => ({ ...item, ...(itemMap.get(item.equipmentId) || {}) }));
  }
  return transaction.items?.length ? transaction.items : [{ equipmentId: transaction.equipmentId, equipmentName: transaction.equipmentName, inventoryCode: transaction.inventoryCode, quantity: transaction.quantity || 1 }];
}
