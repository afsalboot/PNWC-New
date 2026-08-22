"use client";

import Link from "next/link";
import { ArrowLeftRight, ChartLine, House, PackageCheck, Plus, UserRound, UsersRound } from "lucide-react";
import { views } from "./constants";

const navIcons = {
  dashboard: House,
  borrowers: UsersRound,
  equipment: PackageCheck,
  transactions: ArrowLeftRight,
  profile: UserRound,
};

function DockLink({ view, activeView }) {
  const Icon = navIcons[view.icon] || ChartLine;
  const active = activeView === view.label;
  return (
    <Link
      className={`flex min-h-[52px] min-w-0 touch-manipulation items-center justify-center gap-3 rounded-[13px] border border-transparent px-1 text-sm font-bold no-underline lg:min-h-[46px] lg:justify-start lg:px-3.5 ${active ? "bg-[#d9eee4] text-[#143e34] lg:border-white/10 lg:bg-white/15 lg:text-white" : "text-[#66746f] hover:bg-[#edf6f1] lg:text-white/70 lg:hover:bg-white/10 lg:hover:text-white"}`}
      href={view.href}
    >
      <Icon className="h-[18px] w-[18px] shrink-0 lg:h-[19px] lg:w-[19px]" strokeWidth={2.4} />
      <span className="hidden lg:block">{view.label}</span>
    </Link>
  );
}

export function BottomNav({ activeView, user }) {
  const visibleViews = views.filter(
    (view) => !view.roles || view.roles.includes(user?.role),
  );
  const dockViews = visibleViews.filter((view) => view.icon !== "profile");
  const leftViews = dockViews.slice(0, Math.ceil(dockViews.length / 2));
  const rightViews = dockViews.slice(Math.ceil(dockViews.length / 2));

  return (
    <nav className="fixed right-2 bottom-[max(8px,env(safe-area-inset-bottom))] left-2 z-30 grid min-h-16 grid-cols-[minmax(0,1fr)_52px_minmax(0,1fr)] items-center gap-1 rounded-[18px] border border-[#dce4de] bg-white/95 p-1 shadow-[0_18px_44px_rgba(20,47,40,0.17)] backdrop-blur-xl sm:right-auto sm:bottom-[max(14px,env(safe-area-inset-bottom))] sm:left-1/2 sm:min-h-[68px] sm:w-[calc(100%_-_2rem)] sm:max-w-[620px] sm:-translate-x-1/2 sm:grid-cols-[minmax(0,1fr)_58px_minmax(0,1fr)] sm:gap-1.5 sm:rounded-[20px] sm:p-[7px] lg:top-[104px] lg:right-auto lg:bottom-[106px] lg:left-7 lg:flex lg:min-h-0 lg:w-[216px] lg:translate-x-0 lg:flex-col lg:items-stretch lg:gap-[7px] lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none" aria-label="Primary navigation">
      <div className="grid min-w-0 grid-flow-col auto-cols-fr gap-[3px] lg:contents">
        <>
          {leftViews.map((view) => (
            <DockLink key={view.label} view={view} activeView={activeView} />
          ))}
        </>
      </div>
      <Link
        className="grid h-[50px] w-[50px] touch-manipulation place-items-center justify-self-center rounded-[15px] bg-[#143e34] text-white no-underline shadow-[0_12px_26px_rgba(4,25,20,0.2)] hover:bg-[#205c4e] sm:h-[54px] sm:w-[54px] sm:rounded-2xl lg:order-last lg:mt-auto lg:flex lg:min-h-[46px] lg:w-full lg:items-center lg:justify-start lg:gap-3 lg:rounded-[14px] lg:bg-[#d4f0df] lg:px-3.5 lg:text-sm lg:font-bold lg:text-[#143e34] lg:hover:bg-[#e8f8ef]"
        href="/transactions?issue=1"
        aria-label="Lend equipment"
        title="Lend equipment"
        onClick={() => window.dispatchEvent(new Event("openIssueEquipment"))}
      >
        <Plus className="h-5 w-5 shrink-0" strokeWidth={2.8} />
        <span className="hidden lg:block">Lend equipment</span>
      </Link>
      <div className="grid min-w-0 grid-flow-col auto-cols-fr gap-[3px] lg:contents">
        <>
          {rightViews.map((view) => (
            <DockLink key={view.label} view={view} activeView={activeView} />
          ))}
        </>
      </div>
    </nav>
  );
}
