"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, ChevronRight, Info, LogOut, Search, Settings, UserRound, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { formatRole } from "./constants";
import { PageSkeleton } from "./display";
import { Avatar, BottomNav, Sidebar } from "./navigation";
import { ActionMenu } from "./overlays";

const searchableViews = ["Transactions", "Borrowers", "Equipment", "Returns", "Users"];
const searchPlaceholders = {
  Transactions: "Search ID, borrower, phone or equipment",
  Borrowers: "Search name, phone, address or ID",
  Equipment: "Search name, code, category or condition",
  Returns: "Search borrower, equipment, code or receiver",
  Users: "Search name, username, email or role",
};
const pageTitles = {
  Home: "Overview",
};
const viewDescriptions = {
  Home: "Live lending activity and inventory health at a glance.",
  Transactions: "Lend equipment, receive returns and follow every handover.",
  Borrowers: "Borrower details and their equipment history.",
  Equipment: "Stock, condition and availability of every item.",
  Returns: "Completed returns and who received them.",
  Users: "Volunteer accounts and team access.",
  Profile: "Your details and how your team sees you.",
  Settings: "Sign-in, team access and your account.",
};

/**
 * Page frame for every signed-in screen:
 * sidebar (md+), sticky top bar, page header (title, description, search,
 * actions), status message, content and the phone bottom bar.
 */
export function AppLayout({ activeView, title, description, actions, search, onSearch, loading, message, children }) {
  const { user, logout } = useAuth();
  const [topBarHidden, setTopBarHidden] = useState(false);
  const [dismissedMessage, setDismissedMessage] = useState("");
  const [shellMessage, setShellMessage] = useState("");
  const shownMessage = shellMessage || message;
  const showSearch = searchableViews.includes(activeView) && typeof onSearch === "function";
  const showMessage = Boolean(shellMessage) || (!loading && Boolean(message) && message !== dismissedMessage);
  const heading = title || pageTitles[activeView] || activeView;
  const subheading = description ?? viewDescriptions[activeView];

  useEffect(() => {
    let lastScrollY = window.scrollY;
    function handleScroll() {
      const currentScrollY = window.scrollY;
      setTopBarHidden(currentScrollY > lastScrollY && currentScrollY > 80);
      lastScrollY = currentScrollY;
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-dvh">
      <Sidebar activeView={activeView} user={user} />

      <div className="min-w-0 md:pl-[84px] lg:pl-64">
        <TopBar activeView={activeView} heading={heading} user={user} logout={logout} onError={setShellMessage} hidden={topBarHidden} />

        <main className="mx-auto w-full max-w-7xl min-w-0 px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-7 md:pb-12 lg:px-8">
          <header className="mb-5 flex min-w-0 flex-col gap-4 sm:mb-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <h1 className="m-0 font-display text-[1.625rem] leading-tight font-bold tracking-tight text-ink sm:text-[2rem]">{heading}</h1>
              {subheading && <p className="mt-1 mb-0 max-w-2xl text-sm text-muted sm:text-[0.9375rem]">{subheading}</p>}
            </div>
            {(showSearch || actions) && (
              <div className="flex min-w-0 flex-col gap-2.5 sm:flex-row sm:items-center lg:shrink-0 lg:justify-end">
                {showSearch && <SearchInput value={search} onChange={onSearch} placeholder={searchPlaceholders[activeView] || `Search ${activeView.toLowerCase()}`} />}
                {actions && <div className="flex gap-2 *:flex-1 sm:*:flex-none">{actions}</div>}
              </div>
            )}
          </header>

          {showMessage && (
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-3 text-sm font-medium text-brand-800 animate-pop-in" role="status">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1">{shownMessage}</span>
              <button
                type="button"
                className="-my-1 -mr-1.5 grid size-7 shrink-0 place-items-center rounded-lg text-brand-700 hover:bg-brand-100"
                onClick={() => (shellMessage ? setShellMessage("") : setDismissedMessage(message))}
                aria-label="Dismiss message"
              >
                <X className="size-4" />
              </button>
            </div>
          )}

          <div className="grid min-w-0 gap-4 sm:gap-5" aria-busy={loading}>
            {loading ? <PageSkeleton /> : children}
          </div>
        </main>
      </div>

      <BottomNav activeView={activeView} user={user} />
    </div>
  );
}

function SearchInput({ value, onChange, placeholder }) {
  const inputRef = useRef(null);
  return (
    <label className="relative block min-w-0 sm:flex-1 lg:w-80 lg:flex-none">
      <span className="sr-only">Search</span>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-faint" aria-hidden="true" />
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        className="input pr-10 pl-10 shadow-card [&::-webkit-search-cancel-button]:hidden"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
      {value && (
        <button type="button" className="btn btn-ghost btn-icon btn-sm absolute top-1/2 right-1 size-9 min-h-9 -translate-y-1/2" onMouseDown={(event) => event.preventDefault()} onClick={() => { onChange(""); inputRef.current?.focus(); }} aria-label="Clear search">
          <X />
        </button>
      )}
    </label>
  );
}

function TopBar({ activeView, heading, user, logout, onError, hidden }) {
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      onError(error.message || "Could not sign out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className={`sticky top-0 z-30 border-b border-line/80 bg-canvas/85 pt-[env(safe-area-inset-top)] backdrop-blur-md transition-transform duration-300 md:translate-y-0 ${hidden ? "-translate-y-full" : "translate-y-0"}`}>
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
        <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5 text-ink no-underline md:hidden">
          <Image className="size-9 rounded-xl border border-line object-cover" src="/Logo.jpeg" alt="" width={36} height={36} />
          <span className="min-w-0">
            <strong className="block text-sm leading-tight tracking-[0.08em]">PNWC</strong>
            <span className="block truncate text-xs text-muted">Equipment lending</span>
          </span>
        </Link>

        <nav className="hidden min-w-0 items-center gap-1.5 text-sm md:flex" aria-label="Breadcrumb">
          <Link href="/dashboard" className="text-muted no-underline hover:text-ink">Workspace</Link>
          <ChevronRight className="size-4 text-faint" aria-hidden="true" />
          <span className="truncate font-semibold text-ink" aria-current="page">{activeView === "Home" ? "Overview" : heading}</span>
        </nav>

        <ActionMenu
          label="Account menu"
          triggerClassName="flex items-center gap-2 rounded-xl p-1 pr-1.5 transition-colors hover:bg-surface sm:pr-2"
          trigger={(
            <>
              <Avatar user={user} className="size-9 rounded-xl text-sm" />
              <span className="hidden max-w-40 min-w-0 text-left lg:block">
                <span className="block truncate text-sm leading-tight font-semibold text-ink">{user?.name || "PNWC team"}</span>
                <span className="block truncate text-xs text-muted">{formatRole(user?.role)}</span>
              </span>
              <ChevronDown className="hidden size-4 text-muted sm:block" aria-hidden="true" />
            </>
          )}
          header={(
            <div className="flex min-w-0 items-center gap-3">
              <Avatar user={user} className="size-10 rounded-xl text-sm" />
              <span className="min-w-0">
                <strong className="block truncate text-sm font-semibold text-ink">{user?.name || "PNWC team"}</strong>
                <span className="block truncate text-xs text-muted">@{user?.username || "user"} · {formatRole(user?.role)}</span>
              </span>
            </div>
          )}
          items={[
            { label: "Your profile", icon: UserRound, href: "/profile" },
            { label: "Settings", icon: Settings, href: "/settings" },
            { label: loggingOut ? "Signing out…" : "Sign out", icon: LogOut, onSelect: handleLogout, danger: true, separated: true },
          ]}
        />
      </div>
    </header>
  );
}
