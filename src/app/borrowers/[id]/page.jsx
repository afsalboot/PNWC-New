"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, History, MapPin, Phone, UserRound } from "lucide-react";
import { api, emptyBorrower, formatDate } from "@/components/app/constants";
import { BorrowerFormModal } from "@/components/app/BorrowerFormModal";
import { getInitials } from "@/components/app/navigation";
import { AppLayout, DetailGrid, EmptyState, Pill, RecordActions, SectionHeader, StatTile } from "@/components/app/ui";
import { usePnwcData } from "@/components/app/usePnwcData";

export default function BorrowerDetailsPage() {
  const params = useParams();
  const [editingBorrower, setEditingBorrower] = useState(null);
  const { loading, message, setMessage, borrowers, transactions, loadData } = usePnwcData(["borrowers", "transactions"]);
  const borrower = borrowers.find((row) => row.id === params.id || row.borrowerId === params.id || row.code === params.id);
  const rentals = borrower ? transactions.filter((transaction) => transaction.borrowerId === borrower.id) : [];
  const totalProducts = rentals.reduce((sum, transaction) => sum + (transaction.items?.length ? transaction.items.reduce((itemSum, item) => itemSum + Number(item.quantity || 1), 0) : Number(transaction.quantity || 1)), 0);
  const activeProducts = rentals.reduce((sum, transaction) => sum + getRemainingItems(transaction).reduce((itemSum, item) => itemSum + item.quantity, 0), 0);

  async function saveBorrower() {
    await api(`/api/borrowers/${editingBorrower.id}`, { method: "PATCH", body: JSON.stringify(editingBorrower) });
    setEditingBorrower(null);
    setMessage("Borrower updated.");
    await loadData();
  }

  return (
    <AppLayout activeView="Borrowers" title="Borrower" description="Contact details and equipment history." loading={loading} message={message}>
      {borrower ? (
        <div className="grid min-w-0 gap-4 lg:gap-5">
          <section className="card p-4 sm:p-6">
            <Link href="/borrowers" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted no-underline hover:text-brand-700">
              <ArrowRight className="size-4 rotate-180" aria-hidden="true" />
              All borrowers
            </Link>
            <div className="flex min-w-0 items-start gap-4">
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-100 text-lg font-bold text-brand-900 sm:size-16" aria-hidden="true">{getInitials(borrower.name)}</span>
              <div className="min-w-0 flex-1">
                <h2 className="m-0 truncate font-display text-2xl font-bold tracking-tight text-ink sm:text-[1.75rem]">{borrower.name}</h2>
                <span className="mt-1 inline-flex rounded-lg bg-subtle px-2.5 py-1 font-mono text-xs font-semibold text-ink-soft ring-1 ring-line ring-inset">{borrower.borrowerId || borrower.code || "—"}</span>
                <div className="mt-3 flex min-w-0 flex-col gap-2 text-sm text-ink-soft sm:flex-row sm:flex-wrap sm:gap-x-6">
                  {borrower.phone && <a href={`tel:${borrower.phone}`} className="inline-flex min-w-0 items-center gap-2 text-ink-soft no-underline hover:text-brand-700"><Phone className="size-4 shrink-0 text-brand-600" aria-hidden="true" /><span className="truncate">{borrower.phone}</span></a>}
                  {borrower.address && <span className="inline-flex min-w-0 items-center gap-2"><MapPin className="size-4 shrink-0 text-brand-600" aria-hidden="true" /><span className="truncate" title={borrower.address}>{borrower.address}</span></span>}
                </div>
              </div>
              <RecordActions label={`Actions for ${borrower.name}`} onEdit={() => setEditingBorrower({ ...emptyBorrower, ...borrower })} />
            </div>
          </section>

          <section className="grid grid-cols-3 gap-3 sm:gap-4" aria-label="Borrower statistics">
            <StatTile value={rentals.length} label="Transactions" />
            <StatTile value={activeProducts} label="On loan now" />
            <StatTile value={Math.max(0, totalProducts - activeProducts)} label="Returned" />
          </section>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-5">
            <DetailGrid
              icon={UserRound}
              title="Contact information"
              rows={[
                ["Phone", borrower.phone],
                ["Alternate phone", borrower.alternatePhone],
                ["Emergency contact", borrower.emergencyContact],
                ["Address", borrower.address],
                ["City", borrower.city],
                ["State", borrower.state],
                ["Pincode", borrower.pincode],
                ["Notes", borrower.notes],
              ]}
            />

            <section className="card p-4 sm:p-6">
              <SectionHeader icon={History} title="Equipment history" action={<span className="badge bg-subtle text-muted before:hidden">{rentals.length} {rentals.length === 1 ? "record" : "records"}</span>} className="mb-4" />
              {rentals.length ? (
                <ul className="m-0 grid list-none gap-2.5 p-0">
                  {rentals.map((transaction) => {
                    const items = transaction.items?.length ? transaction.items : [{ equipmentName: transaction.equipmentName, inventoryCode: transaction.inventoryCode, equipmentId: transaction.equipmentId, quantity: transaction.quantity }];
                    return (
                      <li key={transaction.id}>
                        <Link href={`/transactions/${transaction.id}`} className="block rounded-xl border border-line p-3.5 no-underline transition-colors hover:border-brand-200 hover:bg-subtle">
                          <div className="flex min-w-0 items-start justify-between gap-3">
                            <div className="min-w-0">
                              <b className="block truncate font-mono text-sm font-semibold text-ink">{transaction.transactionId}</b>
                              <span className="block text-xs text-muted">Issued {formatDate(transaction.transactionDate)}</span>
                            </div>
                            <Pill>{transaction.status}</Pill>
                          </div>
                          <ul className="m-0 mt-3 grid list-none gap-1 p-0">
                            {items.map((item) => {
                              const returned = (transaction.returnedItems || []).filter((returnedItem) => returnedItem.equipmentId === item.equipmentId).reduce((sum, returnedItem) => sum + Number(returnedItem.quantity || 0), 0);
                              const remaining = Math.max(0, Number(item.quantity || 1) - returned);
                              return (
                                <li key={item.equipmentId} className="flex min-w-0 justify-between gap-3 text-sm">
                                  <span className="truncate text-ink-soft">{item.equipmentName}</span>
                                  <span className="shrink-0 text-xs text-muted">{remaining ? `${remaining} of ${item.quantity} out` : `${item.quantity} returned`}</span>
                                </li>
                              );
                            })}
                          </ul>
                          {transaction.returnEvents?.length > 0 && (
                            <p className="m-0 mt-2.5 border-t border-line pt-2.5 text-xs text-muted">
                              Last returned {formatDate(transaction.returnEvents.at(-1).returnDate)} · received by {transaction.returnEvents.at(-1).receivedBy || "team"}
                            </p>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : <EmptyState icon={History} title="No equipment history yet" message="Equipment borrowed by this person will appear here." compact />}
            </section>
          </div>
        </div>
      ) : <EmptyState title="Borrower not found" message="They may have been deleted." action={<Link className="btn btn-secondary" href="/borrowers">Back to borrowers</Link>} />}

      {editingBorrower && (
        <BorrowerFormModal
          borrower={editingBorrower}
          onChange={(key, value) => setEditingBorrower((current) => ({ ...current, [key]: value }))}
          onClose={() => setEditingBorrower(null)}
          onSubmit={saveBorrower}
        />
      )}
    </AppLayout>
  );
}

function getRemainingItems(transaction) {
  const items = transaction.items?.length ? transaction.items : [{ equipmentId: transaction.equipmentId, quantity: transaction.quantity || 1 }];
  const returned = new Map();
  (transaction.returnedItems || []).forEach((item) => {
    const key = String(item.equipmentId);
    returned.set(key, (returned.get(key) || 0) + Number(item.quantity || 0));
  });
  return items.map((item) => ({ ...item, quantity: Math.max(0, Number(item.quantity || 1) - (returned.get(String(item.equipmentId)) || 0)) })).filter((item) => item.quantity > 0);
}
