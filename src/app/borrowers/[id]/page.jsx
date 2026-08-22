"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, MapPin, PackageOpen, Phone } from "lucide-react";
import { formatDate } from "@/components/app/constants";
import { AppLayout, Pill } from "@/components/app/ui";
import { usePnwcData } from "@/components/app/usePnwcData";

export default function BorrowerDetailsPage() {
  const params = useParams();
  const { loading, message, borrowers, transactions } = usePnwcData();
  const borrower = borrowers.find((row) => row.id === params.id || row.borrowerId === params.id || row.code === params.id);
  const rentals = borrower ? transactions.filter((transaction) => transaction.borrowerId === borrower.id) : [];
  const totalProducts = rentals.reduce((sum, transaction) => sum + (transaction.items?.length ? transaction.items.reduce((itemSum, item) => itemSum + Number(item.quantity || 1), 0) : Number(transaction.quantity || 1)), 0);
  const activeProducts = rentals.reduce((sum, transaction) => sum + getRemainingItems(transaction).reduce((itemSum, item) => itemSum + item.quantity, 0), 0);

  return (
    <AppLayout activeView="Borrowers" loading={loading} message={message}>
      {borrower ? (
        <div className="grid min-w-0 gap-4 lg:gap-5">
          <BorrowerSummary borrower={borrower} />

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4" aria-label="Borrower statistics">
            <StatCard value={rentals.length} label="Transactions" />
            <StatCard value={activeProducts} label="On loan" />
            <StatCard value={totalProducts - activeProducts} label="Returned" className="col-span-2 sm:col-span-1" />
          </section>

          <section className="rounded-[22px] border border-slate-200/90 bg-white p-4 sm:p-5 lg:p-6">
            <div className="mb-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">Profile</p>
              <h2 className="mt-1 text-xl font-bold text-slate-950">Borrower information</h2>
            </div>
            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <DetailItem label="Name" value={borrower.name} />
              <DetailItem label="Borrower ID" value={borrower.borrowerId} />
              <DetailItem label="Phone" value={borrower.phone} icon={Phone} />
              <DetailItem label="Address" value={borrower.address} icon={MapPin} featured className="sm:col-span-2" />
              <DetailItem label="City" value={borrower.city} />
              <DetailItem label="State" value={borrower.state} />
              <DetailItem label="Pincode" value={borrower.pincode} />
              <DetailItem label="Alternate phone" value={borrower.alternatePhone} icon={Phone} />
              <DetailItem label="Emergency contact" value={borrower.emergencyContact} />
              <DetailItem label="Notes" value={borrower.notes} className="sm:col-span-2 xl:col-span-3" />
            </div>
          </section>
          <section className="rounded-[22px] border border-slate-200/90 bg-white p-4 sm:p-5 lg:p-6">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">Transactions</p><h2 className="mt-1 text-xl font-bold text-slate-950">Equipment history</h2></div>
              <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">{rentals.length} record{rentals.length === 1 ? "" : "s"}</span>
            </div>
            {rentals.length ? <div className="divide-y divide-slate-200">{rentals.map((transaction) => (
              <article className="min-w-0 py-5 first:pt-1 last:pb-1 [&>small]:mt-3 [&>small]:block [&>small]:text-xs [&>small]:text-slate-500" key={transaction.id}>
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-3"><div className="min-w-0"><b className="block truncate text-slate-950">{transaction.transactionId}</b><span className="mt-0.5 block text-sm text-slate-500">Issued {formatDate(transaction.transactionDate)}</span></div><Pill>{transaction.status}</Pill></div>
                <div className="mt-4 grid gap-2 [&>span]:min-w-0 [&>span]:border-b [&>span]:border-dashed [&>span]:border-slate-200 [&>span]:pb-2 [&>span]:text-sm [&>span]:font-semibold [&>span]:text-slate-700 [&>span:last-child]:border-0 [&>span:last-child]:pb-0">
                  {(transaction.items?.length ? transaction.items : [{ equipmentName: transaction.equipmentName, inventoryCode: transaction.inventoryCode, equipmentId: transaction.equipmentId, quantity: transaction.quantity }]).map((item) => {
                    const returned = (transaction.returnedItems || []).filter((returnedItem) => returnedItem.equipmentId === item.equipmentId).reduce((sum, returnedItem) => sum + Number(returnedItem.quantity || 0), 0);
                    return <span key={item.equipmentId}>{item.equipmentName} · {Math.max(0, Number(item.quantity || 1) - returned)} remaining / {item.quantity} total</span>;
                  })}
                </div>
                {transaction.returnEvents?.length ? transaction.returnEvents.map((event, index) => <small key={`${transaction.id}-return-${index}`}>Returned {formatDate(event.returnDate)} · Received by {event.receivedBy || "Account"}</small>) : <small>No return recorded yet</small>}
                <Link className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 transition hover:text-teal-900" href={`/transactions/${transaction.id}`}>View transaction <ArrowRight size={15} /></Link>
              </article>
            ))}</div> : <div className="grid min-h-52 place-items-center rounded-2xl bg-slate-50 px-5 py-10 text-center"><div><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-teal-100 text-teal-800"><PackageOpen size={22} /></span><h3 className="mt-3 font-bold text-slate-950">No equipment history yet.</h3><p className="mt-1 text-sm text-slate-500">Equipment borrowed by this borrower will appear here.</p></div></div>}
          </section>
        </div>
      ) : <section className="glass panel"><p className="emptyText">Borrower not found.</p></section>}
    </AppLayout>
  );
}

function BorrowerSummary({ borrower }) {
  return (
    <section className="min-w-0 rounded-[22px] border border-slate-200/90 bg-white p-4 sm:p-5 lg:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">Borrower details</p>
      <div className="mt-3 flex min-w-0 items-start gap-3 sm:items-center sm:gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-teal-100 text-sm font-extrabold text-teal-900 sm:size-14">#{compactBorrowerNumber(borrower.borrowerId)}</span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">{borrower.name}</h1>
          <div className="mt-2 flex min-w-0 flex-col gap-1.5 text-sm text-slate-600 sm:flex-row sm:flex-wrap sm:gap-x-5">
            {borrower.phone ? <span className="inline-flex min-w-0 items-center gap-2"><Phone size={15} className="shrink-0 text-teal-700" /><span className="truncate">{borrower.phone}</span></span> : null}
            {borrower.address ? <span className="inline-flex min-w-0 items-center gap-2"><MapPin size={15} className="shrink-0 text-teal-700" /><span className="truncate" title={borrower.address}>{borrower.address}</span></span> : null}
          </div>
        </div>
      </div>
    </section>
  );
}

function StatCard({ value, label, className = "" }) {
  return (
    <div className={`rounded-2xl border border-slate-200/90 bg-white px-4 py-4 sm:px-5 ${className}`}>
      <strong className="block text-2xl font-extrabold tracking-tight text-slate-950">{value}</strong>
      <span className="mt-0.5 block text-sm font-medium text-slate-500">{label}</span>
    </div>
  );
}

function DetailItem({ label, value, icon: Icon, featured = false, className = "" }) {
  if (value === undefined || value === null || value === "") return null;

  return (
    <div className={`min-w-0 rounded-2xl border border-slate-200/90 p-4 ${featured ? "bg-teal-50/60 xl:col-span-2" : "bg-slate-50/60"} ${className}`}>
      <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">{label}</span>
      <span className="mt-2 flex min-w-0 items-start gap-2 text-sm font-semibold leading-6 text-slate-900">
        {Icon ? <Icon size={16} className="mt-1 shrink-0 text-teal-700" /> : null}
        <span className="min-w-0 break-words">{value}</span>
      </span>
    </div>
  );
}

function compactBorrowerNumber(value) {
  const digits = String(value || "").match(/\d+/g)?.join("");
  return digits ? digits.slice(-2).padStart(2, "0") : "--";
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
