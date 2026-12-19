"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { CalendarCheck, Info, PackageCheck } from "lucide-react";
import { formatDate } from "@/components/app/constants";
import { AppLayout, DetailGrid, DetailPage, EmptyState, ProductList, SectionHeader } from "@/components/app/ui";
import { usePnwcData } from "@/components/app/usePnwcData";

export default function ReturnDetailsPage() {
  const params = useParams();
  const { loading, message, transactions } = usePnwcData(["transactions"]);
  const transaction = transactions.find((row) => (
    ["Returned", "Partial"].includes(row.status) && (row.id === params.id || row.transactionId === params.id || row.code === params.id)
  ));

  return (
    <AppLayout activeView="Returns" title="Return" description="What came back, when and who received it." loading={loading} message={message}>
      {transaction ? (
        <DetailPage
          eyebrow="Return"
          title={transaction.borrowerName || "Return details"}
          recordId={transaction.transactionId}
          status={transaction.status}
          backHref="/returns"
          backLabel="All returns"
        >
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-5">
            <ProductList icon={PackageCheck} title="Returned items" subtitle="Items and quantities received" items={getReturnedItems(transaction)} />
            <DetailGrid
              icon={Info}
              title="Return information"
              rows={[
                ["Borrower", transaction.borrowerName],
                ["Returned on", formatDate(transaction.returnDate)],
                ["Received by", transaction.receivedBy || "Team"],
                ["Return condition", transaction.returnCondition],
                ["Issued on", formatDate(transaction.transactionDate)],
                ["Issued by", transaction.issuedBy],
              ]}
            />
          </div>
          {transaction.returnEvents?.length > 1 && (
            <section className="card p-4 sm:p-6">
              <SectionHeader icon={CalendarCheck} title="Return timeline" subtitle="This loan was returned in parts" className="mb-4" />
              <ol className="m-0 grid list-none gap-0 p-0">
                {transaction.returnEvents.map((event, index) => (
                  <li className="relative grid grid-cols-[auto_minmax(0,1fr)] gap-3 pb-4 last:pb-0" key={`${transaction.id}-${index}`}>
                    {index < transaction.returnEvents.length - 1 && <span className="absolute top-6 bottom-0 left-[5px] w-px bg-line" aria-hidden="true" />}
                    <span className="mt-1.5 size-3 rounded-full bg-brand-500 ring-4 ring-brand-50" aria-hidden="true" />
                    <div className="min-w-0">
                      <b className="block text-sm font-semibold text-ink">{formatDate(event.returnDate)}</b>
                      <span className="text-sm text-muted">{event.receivedBy || "Team"} received {event.items?.length || 0} {event.items?.length === 1 ? "item" : "items"}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </DetailPage>
      ) : <EmptyState title="Return not found" message="It may have been deleted or not returned yet." action={<Link className="btn btn-secondary" href="/returns">Back to returns</Link>} />}
    </AppLayout>
  );
}

function getReturnedItems(transaction) {
  if (transaction.returnedItems?.length) {
    const itemMap = new Map((transaction.items || []).map((item) => [item.equipmentId, item]));
    return transaction.returnedItems.map((item) => ({ ...(itemMap.get(item.equipmentId) || {}), ...item }));
  }
  return transaction.items?.length ? transaction.items : [{ equipmentId: transaction.equipmentId, equipmentName: transaction.equipmentName, inventoryCode: transaction.inventoryCode, quantity: transaction.quantity || 1 }];
}
