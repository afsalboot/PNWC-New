"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeftRight, ClipboardCheck, House, PackageCheck, Plus, UsersRound } from "lucide-react";
import { formatRole, views } from "./constants";
import { hapticTap } from "./native";

export const navIcons = {
  dashboard: House,
  transactions: ArrowLeftRight,
  returns: ClipboardCheck,
  borrowers: UsersRound,
  equipment: PackageCheck,
};

export function visibleViews(user) {
  return views.filter((view) => !view.roles || view.roles.includes(user?.role));
}

export function getInitials(name) {
  return String(name || "P")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function Avatar({ user, className = "size-9 rounded-xl text-sm" }) {
  return user?.profileImage ? (
    <img src={user.profileImage} alt="" className={`shrink-0 object-cover ${className}`} />
  ) : (
    <span className={`grid shrink-0 place-items-center bg-brand-100 font-semibold text-brand-900 ${className}`} aria-hidden="true">{getInitials(user?.name || user?.username)}</span>
  );
}

/**
 * "Lend equipment" entry point. On the Transactions page it opens the issue
 * modal directly; elsewhere it navigates there with `?issue=1`.
 */
export function LendAction({ activeView, className, children, ...props }) {
  if (activeView === "Transactions") {
    return (
      <button
        type="button"
        className={className}
        onClick={() => {
          hapticTap();
          window.dispatchEvent(new Event("openIssueEquipment"));
        }}
        {...props}
      >
        {children}
      </button>
    );
  }
  return (
    <Link href="/transactions?issue=1" className={className} onClick={hapticTap} {...props}>
      {children}
    </Link>
  );
}

/** Tablet: 84px icon rail. Desktop (lg): 256px sidebar with labels and user card. */
export function Sidebar({ activeView, user }) {
  const items = visibleViews(user);

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[84px] flex-col bg-brand-900 pt-[env(safe-area-inset-top)] text-white md:flex lg:w-64" aria-label="Sidebar">
      <Link href="/dashboard" className="flex h-16 shrink-0 items-center justify-center gap-3 px-3 text-white no-underline lg:justify-start lg:px-5">
        <Image className="size-10 rounded-xl border border-white/20 object-cover" src="/Logo.jpeg" alt="PNWC" width={40} height={40} />
        <span className="hidden min-w-0 lg:block">
          <strong className="block text-base leading-tight tracking-[0.08em]">PNWC</strong>
          <span className="block truncate text-xs text-white/60">Equipment lending</span>
        </span>
      </Link>

      <div className="px-3 pt-3 lg:px-4">
        <LendAction
          activeView={activeView}
          aria-label="Lend equipment"
          className="flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-xl bg-accent-600 px-2 text-[11px] font-semibold text-white no-underline shadow-[0_8px_20px_rgb(234_79_157/0.35)] transition-colors hover:bg-accent-700 lg:flex-row lg:gap-2.5 lg:text-sm"
        >
          <Plus className="size-5" strokeWidth={2.5} aria-hidden="true" />
          <span className="lg:hidden">Lend</span>
          <span className="hidden lg:inline">Lend equipment</span>
        </LendAction>
      </div>

      <nav className="mt-5 grid gap-1 px-3 lg:px-4" aria-label="Primary">
        <span className="mb-1 hidden px-3 text-[11px] font-semibold tracking-[0.08em] text-white/45 uppercase lg:block">Workspace</span>
        {items.map((view) => {
          const Icon = navIcons[view.icon] || House;
          const active = activeView === view.label;
          return (
            <Link
              key={view.href}
              href={view.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-[11px] font-medium no-underline transition-colors lg:flex-row lg:gap-3 lg:px-3 lg:text-sm ${active ? "bg-white/12 text-white" : "text-white/65 hover:bg-white/8 hover:text-white"}`}
            >
              <Icon className="size-5 shrink-0" strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
              <span className="max-w-full truncate">{view.label}</span>
              {active && <span className="ml-auto hidden size-1.5 rounded-full bg-accent-400 lg:block" aria-hidden="true" />}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:p-4">
        <Link
          href="/profile"
          aria-current={activeView === "Profile" ? "page" : undefined}
          className={`flex items-center justify-center gap-3 rounded-xl p-2 text-white no-underline transition-colors lg:justify-start ${activeView === "Profile" ? "bg-white/12" : "hover:bg-white/8"}`}
          title="Your profile"
        >
          <Avatar user={user} className="size-10 rounded-xl text-sm" />
          <span className="hidden min-w-0 lg:block">
            <strong className="block truncate text-sm font-semibold">{user?.name || "PNWC team"}</strong>
            <span className="block truncate text-xs text-white/60">{formatRole(user?.role)}</span>
          </span>
        </Link>
      </div>
    </aside>
  );
}

// Each page renders its own BottomNav, so these survive page changes: where
// the highlight was (to slide it from there) and whether the bar has
// already appeared (it slides up only once per app load).
let lastHighlight = null; // { index, visible }
let barShown = false;

/**
 * Phones only: four tabs with a raised "Lend" button in the middle. The
 * highlight slides to the tapped tab straight away (before the next page
 * loads), and the icon pops when it becomes active.
 */
export function BottomNav({ activeView, user }) {
  const items = visibleViews(user).filter((view) => view.bottomNav !== false);
  const middle = Math.ceil(items.length / 2);
  // Grid columns; null is the Lend button in the middle.
  const columns = [...items.slice(0, middle), null, ...items.slice(middle)];
  const activeIndex = columns.findIndex((view) => view && isTabActive(view, activeView));

  const [highlight, setHighlight] = useState(() => lastHighlight || { index: Math.max(activeIndex, 0), visible: activeIndex >= 0 });
  const [poppedIndex, setPoppedIndex] = useState(-1);
  const [entering] = useState(() => !barShown);

  function moveHighlight(next) {
    lastHighlight = next;
    setHighlight(next);
    if (next.visible) setPoppedIndex(next.index);
  }

  useEffect(() => {
    barShown = true;
    const target = activeIndex >= 0 ? { index: activeIndex, visible: true } : { index: highlight.index, visible: false };
    lastHighlight = target;
    if (target.index === highlight.index && target.visible === highlight.visible) return undefined;
    // Next frame, so the highlight starts from where the last page left it.
    const frame = requestAnimationFrame(() => moveHighlight(target));
    return () => cancelAnimationFrame(frame);
    // Only page changes move it; taps move it themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex]);

  function renderTab(view, index) {
    const Icon = navIcons[view.icon] || House;
    const active = highlight.visible && highlight.index === index;
    return (
      <Link
        key={view.href}
        href={view.href}
        aria-current={activeIndex === index ? "page" : undefined}
        onClick={() => {
          if (!active) moveHighlight({ index, visible: true });
        }}
        className={`group relative flex min-w-0 touch-manipulation flex-col items-center justify-center gap-1 py-1.5 text-[11px] font-medium no-underline transition-colors duration-300 ${active ? "text-accent-700" : "text-muted"}`}
      >
        <span className="grid h-7 w-12 place-items-center transition-transform duration-150 group-active:scale-90">
          <Icon className={`size-5 ${poppedIndex === index && active ? "animate-tab-pop" : ""}`} strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
        </span>
        <span className="max-w-full truncate">{view.label}</span>
      </Link>
    );
  }

  return (
    <nav className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgb(40_30_80/0.06)] backdrop-blur-md in-data-[keyboard=open]:hidden md:hidden ${entering ? "animate-bar-in" : ""}`} aria-label="Primary">
      <div className="relative mx-auto grid h-16 max-w-lg grid-cols-5 items-center px-1">
        {/* The sliding highlight: one column wide, laid out like a tab so the pill sits behind the icon. */}
        <div className="pointer-events-none absolute inset-y-0 left-1 w-[calc((100%-0.5rem)/5)] transition-transform duration-[420ms] ease-[cubic-bezier(0.3,1.3,0.5,1)]" style={{ transform: `translateX(${highlight.index * 100}%)` }} aria-hidden="true">
          <div className="flex h-full flex-col items-center justify-center gap-1 py-1.5 text-[11px]">
            <span className={`h-7 w-12 rounded-full bg-accent-100 transition-[opacity,scale] duration-300 ${highlight.visible ? "scale-100 opacity-100" : "scale-50 opacity-0"}`} />
            <span className="invisible">Tab</span>
          </div>
        </div>
        {columns.map((view, index) => view ? renderTab(view, index) : (
          <div className="flex justify-center" key="lend">
            <LendAction
              activeView={activeView}
              aria-label="Lend equipment"
              className={`group -mt-6 grid size-14 touch-manipulation place-items-center rounded-2xl bg-linear-135 from-accent-500 via-brand-500 to-logo-blue text-white no-underline shadow-[0_10px_24px_rgb(234_79_157/0.35)] ring-4 ring-canvas transition-[scale,box-shadow] duration-200 ease-[cubic-bezier(0.3,1.5,0.5,1)] active:scale-90 active:shadow-[0_4px_12px_rgb(234_79_157/0.3)] ${entering ? "animate-lend-in" : ""}`}
            >
              <Plus className="size-6 transition-transform duration-300 ease-[cubic-bezier(0.3,1.5,0.5,1)] group-active:rotate-90" strokeWidth={2.6} aria-hidden="true" />
            </LendAction>
          </div>
        ))}
      </div>
    </nav>
  );
}

function isTabActive(view, activeView) {
  return activeView === view.label || (view.label === "Transactions" && activeView === "Returns");
}
