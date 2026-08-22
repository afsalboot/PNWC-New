"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { LogOut, UserRound } from "lucide-react";
import { formatRole } from "./constants";

export function Navbar({ activeView, user, logout, hidden }) {
  const [loggingOut, setLoggingOut] = useState(false);
  const showProfileLink = activeView !== "Profile";
  const showLogout = activeView === "Profile";

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className={`fixed top-[max(0.5rem,env(safe-area-inset-top))] right-2 left-2 z-30 flex h-[66px] min-w-0 items-center justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#143e34] px-3 py-2.5 text-white shadow-[0_24px_60px_rgba(20,62,52,0.22)] transition-transform sm:top-3.5 sm:right-4 sm:left-4 sm:h-[72px] sm:px-3.5 lg:inset-y-4 lg:right-auto lg:left-4 lg:h-auto lg:w-60 lg:flex-col lg:items-stretch lg:rounded-3xl lg:p-[18px] ${hidden ? "-translate-y-24 lg:translate-y-0" : "translate-y-0"}`}>
      <div className="flex items-center gap-3">
        <Image className="h-10 w-10 rounded-[14px] border-2 border-white/25 object-cover sm:h-11 sm:w-11" src="/Logo.jpeg" alt="PNWC logo" width={46} height={46} priority />
        <div className="grid min-w-0 gap-0.5">
          <strong className="text-[1.08rem] tracking-[0.08em]">PNWC</strong>
          <span className="hidden text-xs font-semibold text-white/60 sm:block">Equipment lending</span>
        </div>
      </div>
      <div className="flex items-center gap-2.5 lg:border-t lg:border-white/10 lg:pt-4">
        <div className="hidden min-w-0 flex-1 gap-0.5 lg:grid">
          <strong className="truncate text-sm">{user?.name || "PNWC team"}</strong>
          <span className="text-xs font-semibold text-white/60">{formatRole(user?.role)}</span>
        </div>
        {showProfileLink && (
          <Link className="grid h-[38px] w-[38px] place-items-center overflow-hidden rounded-xl border border-white/15 bg-white/10 text-white no-underline hover:bg-white/15" href="/profile" aria-label="Profile" title={user ? `Profile ${user.name}` : "Profile"}>
            {user?.profileImage ? <img src={user.profileImage} alt="" className="h-full w-full object-cover" /> : <UserRound className="h-[17px] w-[17px]" />}
          </Link>
        )}
        {showLogout && (
          <button className="loadingButton grid h-[38px] w-[38px] place-items-center rounded-xl border border-white/15 bg-white/10 text-[#ffd7d2] hover:bg-white/15" aria-label="Logout" title="Logout" onClick={handleLogout} disabled={loggingOut} aria-busy={loggingOut}>
            <span className="buttonContent"><LogOut className="h-4 w-4" /></span>
            {loggingOut && <span className="buttonSpinner" aria-hidden="true" />}
          </button>
        )}
      </div>
    </header>
  );
}
