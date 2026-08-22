"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Boxes,
  ChartNoAxesCombined,
  ClipboardCheck,
  Gauge,
  PackageCheck,
  PackageOpen,
  PackagePlus,
  PackageSearch,
  RotateCcw,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDate } from "@/components/app/constants";
import { AppLayout, Pill } from "@/components/app/ui";
import { usePnwcData } from "@/components/app/usePnwcData";

const LOW_STOCK_THRESHOLD = 2;
const movementRanges = [
  { value: "7d", label: "7 Days" },
  { value: "30d", label: "30 Days" },
  { value: "6m", label: "6 Months" },
  { value: "1y", label: "1 Year" },
];

export default function DashboardPage() {
  const [search, setSearch] = useState("");
  const [movementRange, setMovementRange] = useState("6m");
  const { loading, message, stats, equipment, transactions } = usePnwcData();

  const dashboard = useMemo(() => {
    const activeTransactions = transactions
      .filter((transaction) => ["Active", "Partial"].includes(transaction.status))
      .sort((left, right) => dateValue(right.transactionDate) - dateValue(left.transactionDate));
    const returnedTransactions = transactions
      .filter((transaction) => transaction.status === "Returned")
      .sort((left, right) => dateValue(right.returnDate) - dateValue(left.returnDate));
    const stockTotal = equipment.reduce((sum, item) => sum + Number(item.totalStock || 0), 0);
    const stockAvailable = equipment.reduce((sum, item) => sum + Number(item.availableStock || 0), 0);
    const repairQueue = equipment.filter((item) => item.status === "Maintenance" || item.condition === "Repair Needed");
    const lowStock = equipment.filter((item) => {
      const total = Number(item.totalStock || 0);
      const available = Number(item.availableStock || 0);
      const threshold = Number(item.reorderLevel ?? item.minimumStock ?? LOW_STOCK_THRESHOLD);
      return total > 0 && available <= threshold;
    });

    return {
      activeTransactions,
      returnedTransactions,
      stockTotal,
      stockAvailable,
      availablePercent: stockTotal ? Math.round((stockAvailable / stockTotal) * 100) : 0,
      utilization: stockTotal ? Math.round(((stockTotal - stockAvailable) / stockTotal) * 100) : 0,
      repairQueue,
      lowStock,
      attentionCount: repairQueue.length + lowStock.length,
      categoryCount: new Set(equipment.map((item) => item.category).filter(Boolean)).size,
      inventoryChartData: buildInventoryChartData(equipment),
      statusChartData: buildStatusChartData(equipment),
      topBorrowedChartData: buildTopBorrowedChartData(transactions),
      recentActivity: buildRecentActivity(transactions),
    };
  }, [equipment, transactions]);

  const movementChartData = useMemo(
    () => buildMovementChartData(transactions, movementRange),
    [movementRange, transactions],
  );
  const currentLoans = dashboard.activeTransactions.slice(0, 6);
  const latestReturns = dashboard.returnedTransactions.slice(0, 5);

  return (
    <AppLayout activeView="Home" search={search} onSearch={setSearch} loading={loading} message={message}>
      <DashboardHeader />

      <section className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-5" aria-label="Equipment overview">
        <DashboardStatCard icon={PackageSearch} label="Total Equipment" value={stats.totalEquipment ?? equipment.length} support={`${dashboard.categoryCount} ${dashboard.categoryCount === 1 ? "category" : "categories"}`} />
        <DashboardStatCard icon={PackageCheck} label="Available Stock" value={dashboard.stockAvailable} support={`${dashboard.availablePercent}% of total stock`} tone="blue" />
        <DashboardStatCard icon={PackageOpen} label="Active Issues" value={dashboard.activeTransactions.length} support={`${sumTransactionQuantity(dashboard.activeTransactions)} items currently lent`} tone="gold" />
        <DashboardStatCard icon={Gauge} label="Utilization" value={`${dashboard.utilization}%`} support={`${Math.max(dashboard.stockTotal - dashboard.stockAvailable, 0)} of ${dashboard.stockTotal} units in use`} tone="blue" progress={dashboard.utilization} />
        <DashboardStatCard icon={TriangleAlert} label="Attention" value={dashboard.attentionCount} support={dashboard.attentionCount ? `${dashboard.repairQueue.length} repairs · ${dashboard.lowStock.length} low stock` : "No inventory alerts"} tone="danger" />
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.75fr)]">
        <ChartPanel
          title="Lending & Returns"
          subtitle="Equipment movement over time"
          emptyTitle="No movement data"
          empty="Lending and return activity will appear here."
          hasData={movementChartData.length}
          icon={ChartNoAxesCombined}
          action={<TimeframeSelector value={movementRange} onChange={setMovementRange} />}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={movementChartData} margin={{ top: 12, right: 12, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#e5ebe6" vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={28} tick={{ fill: "#66746f", fontSize: 11, fontWeight: 700 }} />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} tick={{ fill: "#66746f", fontSize: 11, fontWeight: 700 }} />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: "#b8ccc2" }} />
              <Legend iconType="circle" wrapperStyle={{ color: "#66746f", fontWeight: 800, fontSize: 12 }} />
              <Line type="monotone" dataKey="lent" name="Lent" stroke="#2767d8" strokeWidth={2.5} dot={{ r: 3, fill: "#2767d8" }} activeDot={{ r: 5 }} />
              <Line type="monotone" dataKey="returned" name="Returned" stroke="#0f8f84" strokeWidth={2.5} dot={{ r: 3, fill: "#0f8f84" }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartPanel>

        <ChartPanel title="Equipment Status" subtitle="Current inventory distribution" emptyTitle="No status data" empty="Add equipment to see its current distribution." hasData={dashboard.statusChartData.length} icon={Boxes}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={dashboard.statusChartData} dataKey="value" nameKey="name" innerRadius="54%" outerRadius="78%" paddingAngle={3}>
                {dashboard.statusChartData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
              </Pie>
              <text x="50%" y="45%" textAnchor="middle" dominantBaseline="middle" fill="#1a2825" fontSize="24" fontWeight="800">{equipment.length}</text>
              <text x="50%" y="55%" textAnchor="middle" dominantBaseline="middle" fill="#74817c" fontSize="11" fontWeight="700">Equipment</text>
              <Tooltip content={<ChartTooltip />} />
              <Legend iconType="circle" wrapperStyle={{ color: "#66746f", fontWeight: 800, fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartPanel>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.75fr)]">
        <CurrentLoans rows={currentLoans} />
        <NeedsAttention repairQueue={dashboard.repairQueue} lowStock={dashboard.lowStock} />
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.75fr)]">
        <ChartPanel title="Stock by Category" subtitle="Inventory availability across equipment categories" emptyTitle="No inventory data" empty="Add equipment to start seeing inventory distribution." hasData={dashboard.inventoryChartData.length} icon={Boxes}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dashboard.inventoryChartData} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#e5ebe6" vertical={false} />
              <XAxis dataKey="category" tickLine={false} axisLine={false} minTickGap={20} tick={{ fill: "#66746f", fontSize: 11, fontWeight: 700 }} />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} tick={{ fill: "#66746f", fontSize: 11, fontWeight: 700 }} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "#eef5f1" }} />
              <Legend iconType="circle" wrapperStyle={{ color: "#66746f", fontWeight: 800, fontSize: 12 }} />
              <Bar dataKey="total" name="Total" fill="#2767d8" radius={[7, 7, 0, 0]} />
              <Bar dataKey="available" name="Available" fill="#0f8f84" radius={[7, 7, 0, 0]} />
              <Bar dataKey="lent" name="Lent" fill="#d07845" radius={[7, 7, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartPanel>
        <MostBorrowedEquipment rows={dashboard.topBorrowedChartData} />
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <RecentReturns rows={latestReturns} />
        <RecentActivity rows={dashboard.recentActivity} />
      </section>
    </AppLayout>
  );
}

function DashboardHeader() {
  return (
    <section className="flex flex-col gap-4 rounded-[20px] border border-[#dce4de] bg-white p-4 shadow-[0_10px_30px_rgba(24,48,41,0.07)] sm:p-5 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <span className="text-[0.68rem] font-extrabold tracking-[0.1em] text-[#217a67] uppercase">Dashboard</span>
        <h2 className="mt-1 mb-0 text-xl font-[760] tracking-[-0.025em] text-[#1a2825] sm:text-2xl">Equipment operations</h2>
        <p className="mt-1.5 mb-0 max-w-2xl text-sm leading-6 text-[#66746f]">Overview of equipment, lending, returns, and inventory activity.</p>
      </div>
      <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3 lg:w-auto">
        <Link className="primaryButton col-span-2 !min-h-11 !justify-center !rounded-xl !no-underline sm:col-span-1" href="/transactions?issue=1"><PackageOpen className="h-4 w-4" /><span>Issue Equipment</span></Link>
        <Link className="secondaryButton !min-h-11 !justify-center !rounded-xl !no-underline" href="/returns"><RotateCcw className="h-4 w-4" /><span>Return Equipment</span></Link>
        <Link className="secondaryButton !min-h-11 !justify-center !rounded-xl !bg-white !no-underline" href="/equipment/add"><PackagePlus className="h-4 w-4" /><span>Add Equipment</span></Link>
      </div>
    </section>
  );
}

function DashboardStatCard({ icon: Icon, label, value, support, tone = "green", progress }) {
  const tones = {
    green: "bg-[#e4f2eb] text-[#176453]",
    blue: "bg-[#e8f0fb] text-[#275b9e]",
    gold: "bg-[#fff2dc] text-[#94611d]",
    danger: "bg-[#fff0ed] text-[#b5462e]",
  };
  return (
    <article className="grid min-h-[132px] min-w-0 gap-2.5 rounded-[16px] border border-[#dce4de] bg-white p-3 shadow-[0_8px_24px_rgba(24,48,41,0.06)] sm:min-h-[150px] sm:gap-3 sm:rounded-[18px] sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <span className={`grid h-10 w-10 place-items-center rounded-[13px] ${tones[tone] || tones.green}`}><Icon className="h-[19px] w-[19px]" strokeWidth={2.2} aria-hidden="true" /></span>
        <span className="min-w-0 text-right text-[0.6rem] leading-4 font-extrabold tracking-[0.06em] text-[#74817c] uppercase sm:text-[0.67rem] sm:tracking-[0.08em]">{label}</span>
      </div>
      <strong className="text-[1.5rem] leading-none font-[780] tracking-[-0.04em] text-[#1a2825] sm:text-[1.8rem]">{value}</strong>
      <div className="mt-auto grid gap-2">
        {typeof progress === "number" && <div className="h-1.5 overflow-hidden rounded-full bg-[#e7ece8]" aria-label={`${progress}% utilization`}><span className="block h-full rounded-full bg-[#217a67]" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} /></div>}
        <span className="text-[0.67rem] leading-4 font-semibold text-[#74817c] sm:text-xs">{support}</span>
      </div>
    </article>
  );
}

function ChartPanel({ title, subtitle, action, emptyTitle, empty, hasData, icon: Icon = ChartNoAxesCombined, children }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-[18px] border border-[#dce4de] bg-white p-3.5 shadow-[0_8px_24px_rgba(24,48,41,0.06)] sm:rounded-[20px] sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] bg-[#edf5f0] text-[#217a67]"><Icon className="h-[18px] w-[18px]" aria-hidden="true" /></span>
          <div><h2 className="m-0 text-base font-[760] tracking-[-0.02em] text-[#1a2825]">{title}</h2><p className="mt-1 mb-0 text-xs leading-5 text-[#74817c]">{subtitle}</p></div>
        </div>
        {action}
      </div>
      <div className="h-[250px] min-w-0 sm:h-[310px]">
        {hasData ? children : <EmptyState icon={Icon} title={emptyTitle} message={empty} />}
      </div>
    </section>
  );
}

function TimeframeSelector({ value, onChange }) {
  return (
    <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-[#f1f4f1] p-1 [scrollbar-width:none]" aria-label="Movement timeframe">
      {movementRanges.map((range) => <button type="button" className={`min-h-8 shrink-0 rounded-lg border-0 px-2.5 text-[0.7rem] font-extrabold transition-colors ${value === range.value ? "bg-white text-[#176453] shadow-sm" : "bg-transparent text-[#74817c] hover:text-[#1a2825]"}`} key={range.value} aria-pressed={value === range.value} onClick={() => onChange(range.value)}>{range.label}</button>)}
    </div>
  );
}

function CurrentLoans({ rows }) {
  return (
    <DashboardPanel icon={PackageOpen} title="Current Loans" subtitle="Equipment currently with borrowers" action={<Link className="inline-flex items-center gap-1 text-xs font-extrabold text-[#217a67] no-underline hover:text-[#145846]" href="/transactions">View all <ArrowRight className="h-3.5 w-3.5" /></Link>}>
      {rows.length ? <div className="grid gap-2.5">{rows.map((transaction) => (
        <article className="grid gap-3 rounded-2xl border border-[#e0e7e1] bg-[#fbfcfa] p-3.5 xl:grid-cols-[minmax(0,1.4fr)_minmax(120px,0.8fr)_auto] xl:items-center" key={transaction.id}>
          <div className="min-w-0"><b className="block truncate text-sm text-[#1a2825]">{transaction.equipmentName}</b><span className="mt-0.5 block truncate text-xs text-[#74817c]">{transaction.borrowerName || "Borrower not recorded"}</span></div>
          <div className="grid grid-cols-2 gap-2 text-xs xl:grid-cols-1"><span className="text-[#74817c]">Issued <b className="ml-1 text-[#42514c]">{formatDate(transaction.transactionDate)}</b></span><span className="text-[#74817c]">Quantity <b className="ml-1 text-[#42514c]">{transaction.quantity || 1}</b></span></div>
          <Pill>{transaction.status}</Pill>
        </article>
      ))}</div> : <EmptyState icon={PackageCheck} title="No current loans" message="All issued equipment has been returned." compact />}
    </DashboardPanel>
  );
}

function NeedsAttention({ repairQueue, lowStock }) {
  const alerts = [
    { label: "Repair Needed", count: repairQueue.length, detail: "Maintenance or repair condition", icon: Wrench, tone: "bg-[#fff0ed] text-[#b5462e]" },
    { label: "Low Stock", count: lowStock.length, detail: `At or below ${LOW_STOCK_THRESHOLD} available`, icon: TriangleAlert, tone: "bg-[#fff3df] text-[#94611d]" },
  ];
  return (
    <DashboardPanel icon={TriangleAlert} title="Needs Attention" subtitle="Operational inventory alerts">
      {alerts.some((alert) => alert.count) ? <div className="grid gap-2.5">{alerts.map((alert) => (
        <Link className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-[#e0e7e1] bg-[#fbfcfa] p-3.5 no-underline transition hover:border-[#bad2c7] hover:bg-white" href="/equipment" key={alert.label}>
          <span className={`grid h-10 w-10 place-items-center rounded-xl ${alert.tone}`}><alert.icon className="h-[18px] w-[18px]" /></span>
          <span className="min-w-0"><b className="block text-sm text-[#1a2825]">{alert.label}</b><small className="mt-0.5 block truncate text-xs text-[#74817c]">{alert.detail}</small></span>
          <strong className="text-xl text-[#1a2825]">{alert.count}</strong>
        </Link>
      ))}</div> : <EmptyState icon={PackageCheck} title="Everything looks good" message="There are no repair or low-stock alerts." compact />}
    </DashboardPanel>
  );
}

function MostBorrowedEquipment({ rows }) {
  const max = rows[0]?.count || 1;
  return (
    <DashboardPanel icon={ChartNoAxesCombined} title="Most Borrowed Equipment" subtitle="Highest-demand equipment">
      {rows.length ? <ol className="m-0 grid list-none gap-3 p-0">{rows.map((row, index) => (
        <li className="grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-2.5" key={row.name}>
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#edf3ef] text-xs font-extrabold text-[#52615c]">{index + 1}</span>
          <span className="min-w-0"><b className="block truncate text-sm text-[#1a2825]">{row.name}</b><span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[#e7ece8]"><i className="block h-full rounded-full bg-[#217a67]" style={{ width: `${Math.max(8, Math.round((row.count / max) * 100))}%` }} /></span></span>
          <strong className="text-xs text-[#52615c]">{row.count} loans</strong>
        </li>
      ))}</ol> : <EmptyState icon={ChartNoAxesCombined} title="No demand data" message="Borrowing rankings appear after equipment is issued." compact />}
    </DashboardPanel>
  );
}

function RecentReturns({ rows }) {
  return (
    <DashboardPanel icon={ClipboardCheck} title="Recent Returns" subtitle="Latest completed handovers">
      {rows.length ? <div className="grid gap-2.5">{rows.map((transaction) => {
        const returnCondition = transaction.returnCondition || transaction.returnedItems?.at(-1)?.condition || "Condition not recorded";
        return <article className="flex items-start gap-3 rounded-2xl border border-[#e0e7e1] bg-[#fbfcfa] p-3.5" key={transaction.id}>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e4f2eb] text-[#176453]"><RotateCcw className="h-[18px] w-[18px]" /></span>
          <div className="min-w-0 flex-1"><b className="block truncate text-sm text-[#1a2825]">{transaction.equipmentName}</b><span className="mt-0.5 block truncate text-xs text-[#74817c]">Returned by {transaction.borrowerName || "borrower"}</span><small className="mt-1.5 block text-xs font-semibold text-[#52615c]">{formatDate(transaction.returnDate)} · Qty {transaction.quantity || 1} · {returnCondition}</small></div>
        </article>;
      })}</div> : <EmptyState icon={ClipboardCheck} title="No recent returns" message="Completed returns will appear here." compact />}
    </DashboardPanel>
  );
}

function RecentActivity({ rows }) {
  return (
    <DashboardPanel icon={Activity} title="Recent Activity" subtitle="Latest transaction movement">
      {rows.length ? <div className="grid gap-2.5">{rows.map((activity) => (
        <article className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl border border-[#e0e7e1] bg-[#fbfcfa] p-3.5" key={activity.id}>
          <span className={`grid h-9 w-9 place-items-center rounded-xl ${activity.type === "return" ? "bg-[#e4f2eb] text-[#176453]" : "bg-[#e8f0fb] text-[#275b9e]"}`}>{activity.type === "return" ? <RotateCcw className="h-4 w-4" /> : <PackageOpen className="h-4 w-4" />}</span>
          <div className="min-w-0"><b className="block text-sm leading-5 text-[#1a2825]">{activity.text}</b><span className="mt-1 block text-xs font-semibold text-[#74817c]">{formatRelativeTime(activity.timestamp)}</span></div>
        </article>
      ))}</div> : <EmptyState icon={Activity} title="No recent activity" message="Issue and return events will appear here." compact />}
    </DashboardPanel>
  );
}

function DashboardPanel({ icon: Icon, title, subtitle, action, children }) {
  return (
    <section className="min-w-0 rounded-[18px] border border-[#dce4de] bg-white p-3.5 shadow-[0_8px_24px_rgba(24,48,41,0.06)] sm:rounded-[20px] sm:p-5">
      <div className="mb-4 flex min-w-0 items-start justify-between gap-2.5 sm:gap-3">
        <div className="flex min-w-0 items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] bg-[#edf5f0] text-[#217a67]"><Icon className="h-[18px] w-[18px]" /></span><div><h2 className="m-0 text-base font-[760] tracking-[-0.02em] text-[#1a2825]">{title}</h2><p className="mt-1 mb-0 text-xs leading-5 text-[#74817c]">{subtitle}</p></div></div>
        <div className="shrink-0">{action}</div>
      </div>
      {children}
    </section>
  );
}

function EmptyState({ icon: Icon, title, message, compact = false }) {
  return (
    <div className={`grid place-items-center rounded-2xl border border-dashed border-[#d3ddd5] bg-[#f9fbf9] text-center ${compact ? "min-h-36 p-5" : "h-full p-8"}`}>
      <div className="grid max-w-xs justify-items-center gap-2"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#e8f1eb] text-[#217a67]"><Icon className="h-5 w-5" /></span><b className="text-sm text-[#1a2825]">{title}</b><span className="text-xs leading-5 text-[#74817c]">{message}</span></div>
    </div>
  );
}

function buildInventoryChartData(equipment) {
  const grouped = equipment.reduce((data, item) => {
    const category = item.category || "Other";
    const total = Number(item.totalStock || 0);
    const available = Number(item.availableStock || 0);
    const current = data.get(category) || { category, total: 0, available: 0, lent: 0 };
    current.total += total;
    current.available += available;
    current.lent += Math.max(total - available, 0);
    data.set(category, current);
    return data;
  }, new Map());
  return [...grouped.values()].sort((left, right) => right.total - left.total).slice(0, 8);
}

function buildMovementChartData(transactions, range) {
  const now = new Date();
  const dayCount = range === "7d" ? 7 : range === "30d" ? 30 : 0;
  const monthCount = range === "1y" ? 12 : 6;
  const buckets = new Map();

  if (dayCount) {
    for (let index = dayCount - 1; index >= 0; index -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - index);
      buckets.set(dayKey(date), { key: dayKey(date), label: date.toLocaleDateString("en", { month: "short", day: "numeric" }), lent: 0, returned: 0 });
    }
  } else {
    for (let index = monthCount - 1; index >= 0; index -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
      buckets.set(monthKey(date), { key: monthKey(date), label: date.toLocaleDateString("en", { month: "short", ...(monthCount > 6 ? { year: "2-digit" } : {}) }), lent: 0, returned: 0 });
    }
  }

  transactions.forEach((transaction) => {
    addMovementCount(buckets, transaction.transactionDate, "lent", Boolean(dayCount));
    addMovementCount(buckets, transaction.returnDate, "returned", Boolean(dayCount));
  });
  const rows = [...buckets.values()];
  return rows.some((row) => row.lent || row.returned) ? rows : [];
}

function addMovementCount(buckets, value, field, daily) {
  if (!value) return;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return;
  const row = buckets.get(daily ? dayKey(date) : monthKey(date));
  if (row) row[field] += 1;
}

function buildStatusChartData(equipment) {
  const colors = { Available: "#0f8f84", Rented: "#2767d8", Maintenance: "#be5b42", Other: "#8b6bc7" };
  const grouped = equipment.reduce((data, item) => {
    const name = colors[item.status] ? item.status : "Other";
    data.set(name, (data.get(name) || 0) + 1);
    return data;
  }, new Map());
  return [...grouped.entries()].map(([name, value]) => ({ name, value, color: colors[name] }));
}

function buildTopBorrowedChartData(transactions) {
  const grouped = transactions.reduce((data, transaction) => {
    const name = transaction.equipmentName || "Equipment";
    data.set(name, (data.get(name) || 0) + Number(transaction.quantity || 1));
    return data;
  }, new Map());
  return [...grouped.entries()].map(([name, count]) => ({ name, count })).sort((left, right) => right.count - left.count).slice(0, 5);
}

function buildRecentActivity(transactions) {
  return transactions.flatMap((transaction) => {
    const activity = [];
    if (transaction.transactionDate) activity.push({ id: `${transaction.id}-issued`, type: "issue", timestamp: transaction.transactionDate, text: `${transaction.equipmentName || "Equipment"} issued to ${transaction.borrowerName || "borrower"}` });
    if (transaction.returnDate) activity.push({ id: `${transaction.id}-returned`, type: "return", timestamp: transaction.returnDate, text: `${transaction.equipmentName || "Equipment"} returned by ${transaction.borrowerName || "borrower"}` });
    return activity;
  }).filter((activity) => dateValue(activity.timestamp)).sort((left, right) => dateValue(right.timestamp) - dateValue(left.timestamp)).slice(0, 6);
}

function sumTransactionQuantity(transactions) {
  return transactions.reduce((sum, transaction) => sum + Number(transaction.quantity || 1), 0);
}

function formatRelativeTime(value) {
  const timestamp = dateValue(value);
  if (!timestamp) return formatDate(value);
  const difference = Math.max(0, Date.now() - timestamp);
  const minutes = Math.floor(difference / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return formatDate(value);
}

function dateValue(value) {
  const time = value ? new Date(value).getTime() : 0;
  return Number.isNaN(time) ? 0 : time;
}

function dayKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function monthKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}`;
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-[#dce4de] bg-white p-3 text-xs shadow-[0_12px_30px_rgba(18,45,38,0.16)]">
      {label && <b className="mb-1.5 block text-[#1a2825]">{label}</b>}
      {payload.map((item) => <span className="flex items-center gap-2 py-0.5 font-semibold text-[#52615c]" key={item.dataKey || item.name}><i className="h-2 w-2 rounded-full" style={{ background: item.color }} />{item.name}: {item.value}</span>)}
    </div>
  );
}
