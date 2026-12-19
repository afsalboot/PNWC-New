"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Boxes,
  ChartNoAxesCombined,
  ClipboardCheck,
  PackageCheck,
  PackageOpen,
  PackagePlus,
  PackageSearch,
  RotateCcw,
  TriangleAlert,
  UsersRound,
  Wrench,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDate } from "@/components/app/constants";
import { AppLayout, EmptyState, Pill, SectionHeader } from "@/components/app/ui";
import { usePnwcData } from "@/components/app/usePnwcData";

const LOW_STOCK_THRESHOLD = 2;
const movementRanges = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "6m", label: "6M" },
  { value: "1y", label: "1Y" },
];

export default function DashboardPage() {
  const [movementRange, setMovementRange] = useState("6m");
  const { loading, message, stats, equipment, transactions } = usePnwcData(["stats", "equipment", "transactions"]);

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
    <AppLayout
      activeView="Home"
      loading={loading}
      message={message}
      actions={(
        <>
          <Link className="btn btn-secondary" href="/equipment?add=1"><PackagePlus /><span>Add equipment</span></Link>
          <Link className="btn btn-primary" href="/transactions?issue=1"><PackageOpen /><span>Lend equipment</span></Link>
        </>
      )}
    >
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-label="Equipment overview">
        <DashboardStatCard icon={PackageSearch} label="Total equipment" value={stats.totalEquipment ?? equipment.length} support={`${dashboard.categoryCount} ${dashboard.categoryCount === 1 ? "category" : "categories"}`} />
        <DashboardStatCard icon={PackageCheck} label="Available units" value={dashboard.stockAvailable} support={`${dashboard.availablePercent}% of ${dashboard.stockTotal} units`} tone="blue" progress={dashboard.availablePercent} />
        <DashboardStatCard icon={PackageOpen} label="Active loans" value={dashboard.activeTransactions.length} support={`${sumTransactionQuantity(dashboard.activeTransactions)} items with borrowers`} tone="gold" />
        <DashboardStatCard icon={TriangleAlert} label="Needs attention" value={dashboard.attentionCount} support={dashboard.attentionCount ? `${dashboard.repairQueue.length} repair · ${dashboard.lowStock.length} low stock` : "No inventory alerts"} tone={dashboard.attentionCount ? "danger" : "green"} />
      </section>

      <QuickActions />

      <section className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
        <ChartPanel
          title="Lending & returns"
          subtitle="Equipment movement over time"
          emptyTitle="No movement yet"
          empty="Lending and return activity will appear here."
          hasData={movementChartData.length}
          icon={ChartNoAxesCombined}
          action={<TimeframeSelector value={movementRange} onChange={setMovementRange} />}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={movementChartData} margin={{ top: 12, right: 12, left: -20, bottom: 0 }}>
              <CartesianGrid stroke={chartColors.grid} vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={28} tick={axisTick} />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} tick={axisTick} />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: chartColors.cursor }} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={legendStyle} />
              <Line type="monotone" dataKey="lent" name="Lent" stroke={chartColors.blue} strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
              <Line type="monotone" dataKey="returned" name="Returned" stroke={chartColors.green} strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartPanel>

        <ChartPanel title="Equipment status" subtitle="Current inventory distribution" emptyTitle="No equipment yet" empty="Add equipment to see its distribution." hasData={dashboard.statusChartData.length} icon={Boxes}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={dashboard.statusChartData} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="80%" paddingAngle={3} stroke="none">
                {dashboard.statusChartData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
              </Pie>
              <text x="50%" y="44%" textAnchor="middle" dominantBaseline="middle" fill={chartColors.ink} fontSize="26" fontWeight="700">{equipment.length}</text>
              <text x="50%" y="54%" textAnchor="middle" dominantBaseline="middle" fill={chartColors.muted} fontSize="12" fontWeight="500">items</text>
              <Tooltip content={<ChartTooltip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={legendStyle} />
            </PieChart>
          </ResponsiveContainer>
        </ChartPanel>
      </section>

      <section className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
        <CurrentLoans rows={currentLoans} />
        <NeedsAttention repairQueue={dashboard.repairQueue} lowStock={dashboard.lowStock} />
      </section>

      <section className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
        <ChartPanel title="Stock by category" subtitle="Availability across equipment categories" emptyTitle="No inventory data" empty="Add equipment to see stock by category." hasData={dashboard.inventoryChartData.length} icon={Boxes}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dashboard.inventoryChartData} margin={{ top: 12, right: 8, left: -20, bottom: 0 }} barGap={2}>
              <CartesianGrid stroke={chartColors.grid} vertical={false} />
              <XAxis dataKey="category" tickLine={false} axisLine={false} minTickGap={16} tick={axisTick} />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} tick={axisTick} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: chartColors.cursorFill }} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={legendStyle} />
              <Bar dataKey="available" name="Available" fill={chartColors.green} radius={[6, 6, 0, 0]} maxBarSize={28} />
              <Bar dataKey="lent" name="Lent" fill={chartColors.blue} radius={[6, 6, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </ChartPanel>
        <MostBorrowedEquipment rows={dashboard.topBorrowedChartData} />
      </section>

      <section className="grid gap-4 sm:gap-5 lg:grid-cols-2">
        <RecentReturns rows={latestReturns} />
        <RecentActivity rows={dashboard.recentActivity} />
      </section>
    </AppLayout>
  );
}

const chartColors = {
  // Mirrors the globals.css tokens (Recharts needs literal colours).
  green: "#10a37f",
  blue: "#2b53ff",
  red: "#e5484d",
  violet: "#9463ce",
  grid: "#ebe8f2",
  cursor: "#d9c8f3",
  cursorFill: "#f5f1fc",
  ink: "#1c1a2e",
  muted: "#6b6782",
};
const axisTick = { fill: chartColors.muted, fontSize: 11, fontWeight: 500 };
const legendStyle = { color: chartColors.muted, fontWeight: 500, fontSize: 12, paddingTop: 8 };

const statTones = {
  green: "bg-brand-50 text-brand-700",
  blue: "bg-sky-50 text-sky-700",
  gold: "bg-amber-50 text-amber-700",
  danger: "bg-rose-50 text-rose-700",
};

function DashboardStatCard({ icon: Icon, label, value, support, tone = "green", progress }) {
  return (
    <article className="card flex min-w-0 flex-col gap-3 p-3.5 sm:p-5">
      <div className="flex items-center gap-2.5">
        <span className={`grid size-9 shrink-0 place-items-center rounded-xl sm:size-10 ${statTones[tone] || statTones.green}`}>
          <Icon className="size-[18px]" aria-hidden="true" />
        </span>
        <span className="min-w-0 text-xs leading-4 font-medium text-muted sm:text-sm">{label}</span>
      </div>
      <strong className="font-display text-[1.75rem] leading-none font-bold tracking-tight text-ink sm:text-[2rem]">{value}</strong>
      <div className="mt-auto grid gap-2">
        {typeof progress === "number" && (
          <div className="h-1.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
            <span className="block h-full rounded-full bg-brand-500" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
          </div>
        )}
        <span className="text-xs leading-4 text-muted">{support}</span>
      </div>
    </article>
  );
}

const quickActions = [
  { href: "/transactions?issue=1", label: "Lend equipment", detail: "Start a new loan", icon: PackageOpen, tone: "bg-accent-600 text-white" },
  { href: "/transactions", label: "Receive a return", detail: "Close an active loan", icon: RotateCcw, tone: "bg-brand-50 text-brand-700" },
  { href: "/borrowers", label: "Borrowers", detail: "Find a borrower", icon: UsersRound, tone: "bg-sky-50 text-sky-700" },
  { href: "/equipment", label: "Inventory", detail: "Check stock", icon: Boxes, tone: "bg-amber-50 text-amber-700" },
];

function QuickActions() {
  return (
    <nav className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4" aria-label="Quick actions">
      {quickActions.map(({ href, label, detail, icon: Icon, tone }) => (
        <Link key={label} href={href} className="card flex min-w-[200px] shrink-0 snap-start items-center gap-3 p-3.5 no-underline transition-colors hover:border-brand-200 sm:min-w-0">
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone}`}><Icon className="size-[18px]" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <b className="block truncate text-sm font-semibold text-ink">{label}</b>
            <span className="block truncate text-xs text-muted">{detail}</span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-faint" aria-hidden="true" />
        </Link>
      ))}
    </nav>
  );
}

function ChartPanel({ title, subtitle, action, emptyTitle, empty, hasData, icon, children }) {
  return (
    <section className="card min-w-0 overflow-hidden p-4 sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <SectionHeader icon={icon} title={title} subtitle={subtitle} />
        {action}
      </div>
      <div className="h-[240px] min-w-0 sm:h-[300px]">
        {hasData ? children : <EmptyState icon={icon} title={emptyTitle} message={empty} compact />}
      </div>
    </section>
  );
}

function TimeframeSelector({ value, onChange }) {
  return (
    <div className="flex max-w-full shrink-0 gap-1 overflow-x-auto rounded-xl bg-subtle p-1 ring-1 ring-line ring-inset [scrollbar-width:none]" role="group" aria-label="Movement timeframe">
      {movementRanges.map((range) => (
        <button type="button" key={range.value} aria-pressed={value === range.value} onClick={() => onChange(range.value)}
          className={`min-h-8 shrink-0 rounded-lg px-3 text-xs font-semibold transition-colors ${value === range.value ? "bg-surface text-brand-800 shadow-card" : "text-muted hover:text-ink"}`}>
          {range.label}
        </button>
      ))}
    </div>
  );
}

function ViewAllLink({ href, children = "View all" }) {
  return <Link className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-brand-700 no-underline hover:bg-brand-50" href={href}>{children} <ArrowRight className="size-4" aria-hidden="true" /></Link>;
}

function CurrentLoans({ rows }) {
  return (
    <section className="card p-4 sm:p-5">
      <SectionHeader icon={PackageOpen} title="Current loans" subtitle="Equipment currently with borrowers" action={<ViewAllLink href="/transactions" />} className="mb-4" />
      {rows.length ? (
        <ul className="m-0 grid list-none gap-2 p-0">
          {rows.map((transaction) => (
            <li key={transaction.id}>
              <Link href={`/transactions/${transaction.id}`} className="flex min-w-0 items-center gap-3 rounded-xl border border-line px-3.5 py-3 no-underline transition-colors hover:border-brand-200 hover:bg-subtle">
                <div className="min-w-0 flex-1">
                  <b className="block truncate text-sm font-semibold text-ink">{transaction.equipmentName}</b>
                  <span className="mt-0.5 block truncate text-xs text-muted">{transaction.borrowerName || "Borrower not recorded"} · {formatDate(transaction.transactionDate)} · Qty {transaction.quantity || 1}</span>
                </div>
                <Pill>{transaction.status}</Pill>
              </Link>
            </li>
          ))}
        </ul>
      ) : <EmptyState icon={PackageCheck} title="No current loans" message="All issued equipment has been returned." compact />}
    </section>
  );
}

function NeedsAttention({ repairQueue, lowStock }) {
  const alerts = [
    { label: "Repair needed", count: repairQueue.length, detail: "Maintenance or repair condition", icon: Wrench, tone: "bg-rose-50 text-rose-700" },
    { label: "Low stock", count: lowStock.length, detail: `${LOW_STOCK_THRESHOLD} or fewer available`, icon: TriangleAlert, tone: "bg-amber-50 text-amber-700" },
  ];
  return (
    <section className="card p-4 sm:p-5">
      <SectionHeader icon={TriangleAlert} title="Needs attention" subtitle="Inventory alerts" className="mb-4" />
      {alerts.some((alert) => alert.count) ? (
        <div className="grid gap-2">
          {alerts.map((alert) => (
            <Link className="flex items-center gap-3 rounded-xl border border-line px-3.5 py-3 no-underline transition-colors hover:border-brand-200 hover:bg-subtle" href="/equipment" key={alert.label}>
              <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${alert.tone}`}><alert.icon className="size-[18px]" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1"><b className="block text-sm font-semibold text-ink">{alert.label}</b><small className="mt-0.5 block truncate text-xs text-muted">{alert.detail}</small></span>
              <strong className="font-display text-2xl font-bold text-ink">{alert.count}</strong>
            </Link>
          ))}
        </div>
      ) : <EmptyState icon={PackageCheck} title="Everything looks good" message="No repair or low-stock alerts." compact />}
    </section>
  );
}

function MostBorrowedEquipment({ rows }) {
  const max = rows[0]?.count || 1;
  return (
    <section className="card p-4 sm:p-5">
      <SectionHeader icon={ChartNoAxesCombined} title="Most borrowed" subtitle="Highest-demand equipment" className="mb-4" />
      {rows.length ? (
        <ol className="m-0 grid list-none gap-4 p-0">
          {rows.map((row, index) => (
            <li className="grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3" key={row.name}>
              <span className="grid size-7 place-items-center rounded-lg bg-subtle text-xs font-semibold text-muted ring-1 ring-line ring-inset">{index + 1}</span>
              <span className="min-w-0">
                <b className="block truncate text-sm font-semibold text-ink">{row.name}</b>
                <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-line"><i className="block h-full rounded-full bg-brand-500" style={{ width: `${Math.max(8, Math.round((row.count / max) * 100))}%` }} /></span>
              </span>
              <strong className="text-xs font-semibold text-muted">{row.count} {row.count === 1 ? "loan" : "loans"}</strong>
            </li>
          ))}
        </ol>
      ) : <EmptyState icon={ChartNoAxesCombined} title="No demand data" message="Rankings appear after equipment is lent." compact />}
    </section>
  );
}

function RecentReturns({ rows }) {
  return (
    <section className="card p-4 sm:p-5">
      <SectionHeader icon={ClipboardCheck} title="Recent returns" subtitle="Latest completed handovers" action={<ViewAllLink href="/returns" />} className="mb-4" />
      {rows.length ? (
        <ul className="m-0 grid list-none gap-2 p-0">
          {rows.map((transaction) => {
            const returnCondition = transaction.returnCondition || transaction.returnedItems?.at(-1)?.condition || "Condition not recorded";
            return (
              <li key={transaction.id}>
                <Link href={`/returns/${transaction.id}`} className="flex items-start gap-3 rounded-xl border border-line px-3.5 py-3 no-underline transition-colors hover:border-brand-200 hover:bg-subtle">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><RotateCcw className="size-4" aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1">
                    <b className="block truncate text-sm font-semibold text-ink">{transaction.equipmentName}</b>
                    <span className="mt-0.5 block truncate text-xs text-muted">Returned by {transaction.borrowerName || "borrower"}</span>
                    <small className="mt-1 block text-xs text-ink-soft">{formatDate(transaction.returnDate)} · Qty {transaction.quantity || 1} · {returnCondition}</small>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : <EmptyState icon={ClipboardCheck} title="No recent returns" message="Completed returns will appear here." compact />}
    </section>
  );
}

function RecentActivity({ rows }) {
  return (
    <section className="card p-4 sm:p-5">
      <SectionHeader icon={Activity} title="Recent activity" subtitle="Latest lending and returns" className="mb-4" />
      {rows.length ? (
        <ol className="m-0 grid list-none gap-0 p-0">
          {rows.map((activity, index) => (
            <li className="relative grid grid-cols-[auto_minmax(0,1fr)] gap-3 pb-4 last:pb-0" key={activity.id}>
              {index < rows.length - 1 && <span className="absolute top-10 bottom-1 left-[17px] w-px bg-line" aria-hidden="true" />}
              <span className={`relative grid size-9 place-items-center rounded-full ring-4 ring-surface ${activity.type === "return" ? "bg-brand-50 text-brand-700" : "bg-sky-50 text-sky-700"}`}>
                {activity.type === "return" ? <RotateCcw className="size-4" aria-hidden="true" /> : <PackageOpen className="size-4" aria-hidden="true" />}
              </span>
              <div className="min-w-0 pt-1">
                <b className="block text-sm leading-5 font-medium text-ink">{activity.text}</b>
                <span className="mt-0.5 block text-xs text-muted">{formatRelativeTime(activity.timestamp)}</span>
              </div>
            </li>
          ))}
        </ol>
      ) : <EmptyState icon={Activity} title="No recent activity" message="Lending and return events will appear here." compact />}
    </section>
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
  const colors = { Available: chartColors.green, Rented: chartColors.blue, Maintenance: chartColors.red, Other: chartColors.violet };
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
    <div className="rounded-xl border border-line bg-surface px-3 py-2.5 text-xs shadow-raised">
      {label && <b className="mb-1 block font-semibold text-ink">{label}</b>}
      {payload.map((item) => <span className="flex items-center gap-2 py-0.5 font-medium text-ink-soft" key={item.dataKey || item.name}><i className="size-2 rounded-full" style={{ background: item.color || item.payload?.color }} />{item.name}: {item.value}</span>)}
    </div>
  );
}
