"use client";

import { createContext, useContext, useEffect, useId, useLayoutEffect, useState, useRef } from "react";
import { createPortal, flushSync } from "react-dom";
import Link from "next/link";
import {
  CalendarDays,
  ChartLine,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  EllipsisVertical,
  Eye,
  ImageIcon,
  Pencil,
  Plus,
  Search,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { formatDate } from "./constants";
import { Navbar } from "./Navbar";
import { BottomNav } from "./BottomNav";

const searchableViews = ["Transactions", "Borrowers", "Equipment", "Returns", "Users"];
const searchPlaceholders = {
  Transactions: "Find transaction",
  Borrowers: "Find borrower by name, phone, address, or ID",
  Equipment: "Find equipment by name, code, category, or condition",
  Returns: "Find returned equipment, borrower, code, or receiver",
  Users: "Find team member by name, username, email, or role",
};
const monthFormatter = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" });
const dayLabels = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const FormPendingContext = createContext(false);
const viewDescriptions = {
  Home: "Live lending activity and inventory health at a glance.",
  Transactions: "Issue equipment, receive returns, and follow every handover.",
  Borrowers: "Keep borrower details and equipment history organized.",
  Equipment: "Manage stock, condition, availability, and equipment records.",
  Returns: "Review completed returns and receiving details.",
  Users: "Create volunteer accounts and manage team access.",
  Profile: "Manage your account information and session.",
  Settings: "Configure how the PNWC workspace operates.",
};

export function AppLayout({ activeView, search, onSearch, loading, message, children }) {
  const { user, logout } = useAuth();
  const [navHidden, setNavHidden] = useState(false);
  const appSearchRef = useRef(null);
  const showSearch = searchableViews.includes(activeView) && typeof onSearch === "function";
  const showStatus = !loading && Boolean(message);

  useEffect(() => {
    let lastScrollY = window.scrollY;

    function handleScroll() {
      const currentScrollY = window.scrollY;
      const scrollingDown = currentScrollY > lastScrollY;
      setNavHidden(scrollingDown && currentScrollY > 90);
      lastScrollY = currentScrollY;
    }

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <main className="min-h-dvh min-w-0 overflow-x-clip px-2.5 pt-[5.75rem] pb-[calc(6.75rem+env(safe-area-inset-bottom))] sm:px-5 sm:pt-28 md:px-6 lg:overflow-visible lg:py-8 lg:pr-8 lg:pl-[290px]">
      <Navbar activeView={activeView} user={user} logout={logout} hidden={navHidden} />

      <section className="mx-auto mb-4 flex w-full max-w-7xl min-w-0 flex-col gap-3 sm:mb-6 sm:gap-5 md:flex-row md:items-end md:justify-between">
        <div className="grid min-w-0 gap-1">
          <span className="text-xs font-extrabold tracking-[0.12em] text-[#217a67] uppercase">PNWC workspace</span>
          <h1 className="m-0 text-[1.75rem] leading-[1.08] font-[760] tracking-[-0.04em] text-[#1a2825] sm:text-[2.25rem] lg:text-[3.2rem]">{activeView === "Home" ? "Operations overview" : activeView}</h1>
          <p className="mt-1 mb-0 max-w-xl text-[0.82rem] leading-5 text-[#66746f] sm:mt-1.5 sm:text-sm">{viewDescriptions[activeView]}</p>
        </div>
        {showSearch && (
          <label className="grid w-full min-w-0 gap-1 rounded-[14px] border border-[#dce4de] bg-white px-3.5 py-2.5 shadow-[0_8px_24px_rgba(24,48,41,0.07)] md:max-w-[380px]">
            <span className="text-[0.65rem] font-extrabold tracking-[0.08em] text-[#66746f] uppercase">Search</span>
            <span className="relative flex min-w-0 items-center">
              <input ref={appSearchRef} className="min-h-6 min-w-0 flex-1 border-0 bg-transparent !pr-9 !pl-0 text-base font-semibold text-[#1a2825] outline-none placeholder:text-[#8b9893] sm:text-sm" value={search} onChange={(event) => onSearch(event.target.value)} placeholder={searchPlaceholders[activeView] || `Search ${activeView.toLowerCase()}`} />
              {search && <button type="button" className="absolute right-0 grid h-7 w-7 place-items-center rounded-lg border-0 bg-transparent text-[#74817c] hover:bg-[#edf3ef] hover:text-[#143e34]" onMouseDown={(event) => event.preventDefault()} onClick={() => { onSearch(""); appSearchRef.current?.focus(); }} aria-label="Clear search" title="Clear search"><X className="h-4 w-4" /></button>}
            </span>
          </label>
        )}
      </section>

      {showStatus && <div className="mx-auto mb-4 w-full max-w-7xl rounded-xl border border-[#bcded0] bg-[#eaf7f0] px-3.5 py-3 text-sm font-bold text-[#176453]">{message}</div>}
      <section className="mx-auto grid w-full max-w-7xl min-w-0 gap-3 sm:gap-4" aria-busy={loading}>{loading ? <PageSkeleton /> : children}</section>

      <BottomNav activeView={activeView} user={user} />
    </main>
  );
}

export function PageSkeleton() {
  return (
    <div className="pageSkeleton" role="status" aria-label="Loading page content">
      <span className="sr-only">Loading page content</span>
      <section className="glass skeletonFilter" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, index) => <span className="skeletonField" key={index} />)}
      </section>
      <section className="glass panel skeletonPanel" aria-hidden="true">
        <span className="skeletonLine skeletonHeading" />
        <div className="skeletonRows">
          {Array.from({ length: 5 }).map((_, index) => (
            <div className="skeletonRow" key={index}>
              <span className="skeletonAvatar" />
              <div>
                <span className="skeletonLine wide" />
                <span className="skeletonLine" />
              </div>
              <span className="skeletonPill" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function AsyncForm({ onSubmit, onError, children, ...props }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending) return;
    setError("");
    setPending(true);
    try {
      await onSubmit(event);
    } catch (submitError) {
      const message = submitError?.message || "Unable to save these changes. Check the form and try again.";
      setError(message);
      onError?.(submitError);
    } finally {
      setPending(false);
    }
  }

  return (
    <FormPendingContext.Provider value={pending}>
      <form {...props} onSubmit={handleSubmit} aria-busy={pending}>
        {error && <FormAlert>{error}</FormAlert>}
        {children}
      </form>
    </FormPendingContext.Provider>
  );
}

export function FormAlert({ children, tone = "danger", className = "" }) {
  const styles = tone === "warning"
    ? "border-[#ead7ad] bg-[#fff8e8] text-[#805d19]"
    : "border-[#efcbc6] bg-[#fff4f1] text-[#a23e32]";
  return (
    <div className={`col-span-full flex items-start gap-2.5 rounded-[14px] border px-3.5 py-3 text-sm font-semibold leading-5 ${styles} ${className}`.trim()} role="alert">
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

export function LoadingButton({ loading, children, disabled, className = "", ...props }) {
  const formPending = useContext(FormPendingContext);
  const isLoading = loading ?? formPending;

  return (
    <button {...props} className={`loadingButton ${className}`.trim()} disabled={disabled || isLoading} aria-busy={isLoading}>
      <span className="buttonContent">{children}</span>
      {isLoading && <span className="buttonSpinner" aria-hidden="true" />}
    </button>
  );
}

export function Dropdown({
  value,
  options = [],
  onChange,
  placeholder = "Select option",
  searchable = false,
  searchPlaceholder = "Search options",
  disabled = false,
  required = false,
  clearable = false,
  ariaLabel = "Select option",
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [position, setPosition] = useState({ top: 0, left: 0, width: 240, maxHeight: 320 });
  const [viewportVersion, setViewportVersion] = useState(0);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchRef = useRef(null);
  const listboxId = useId();
  const normalizedOptions = options.map(normalizeDropdownOption);
  const selectedOption = normalizedOptions.find((option) => String(option.value) === String(value ?? ""));
  const normalizedQuery = query.trim().toLowerCase();
  const filteredOptions = normalizedOptions.filter((option) => !normalizedQuery || `${option.label} ${option.selectedLabel || ""} ${option.code || ""} ${option.description || ""}`.toLowerCase().includes(normalizedQuery));

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const visualViewport = window.visualViewport;
    const viewportMargin = 12;
    const viewportTop = visualViewport?.offsetTop || 0;
    const viewportLeft = visualViewport?.offsetLeft || 0;
    const viewportWidth = visualViewport?.width || window.innerWidth;
    const viewportHeight = visualViewport?.height || window.innerHeight;
    const mobile = viewportWidth < 640;
    const width = mobile ? viewportWidth - viewportMargin * 2 : Math.max(rect.width, 240);
    const left = mobile ? viewportLeft + viewportMargin : Math.max(viewportLeft + viewportMargin, Math.min(viewportLeft + viewportWidth - width - viewportMargin, rect.left));
    const estimatedHeight = Math.min(340, 20 + filteredOptions.length * 54 + (searchable ? 60 : 0) + (clearable ? 42 : 0));
    const availableBelow = viewportTop + viewportHeight - rect.bottom - viewportMargin;
    const availableAbove = rect.top - viewportTop - viewportMargin;
    const openAbove = availableBelow < Math.min(estimatedHeight, 220) && availableAbove > availableBelow;
    const availableHeight = Math.max(96, openAbove ? availableAbove - 8 : availableBelow - 8);
    const maxHeight = Math.min(340, availableHeight);
    const top = openAbove ? Math.max(viewportTop + viewportMargin, rect.top - Math.min(estimatedHeight, maxHeight) - 8) : rect.bottom + 8;
    setPosition({ top, left, width, maxHeight });
  }, [clearable, filteredOptions.length, open, searchable, viewportVersion]);

  useEffect(() => {
    if (!open) return;

    function closeFromOutside(event) {
      if (triggerRef.current?.contains(event.target) || menuRef.current?.contains(event.target)) return;
      setOpen(false);
      setQuery("");
    }

    function closeFromKeyboard(event) {
      if (event.key === "Escape") {
        setOpen(false);
        setQuery("");
        triggerRef.current?.focus();
      }
    }

    function updateFromViewportChange(event) {
      if (event?.target instanceof Node && menuRef.current?.contains(event.target)) return;
      setViewportVersion((version) => version + 1);
    }

    document.addEventListener("pointerdown", closeFromOutside);
    document.addEventListener("keydown", closeFromKeyboard);
    window.addEventListener("resize", updateFromViewportChange);
    window.addEventListener("scroll", updateFromViewportChange, true);
    window.visualViewport?.addEventListener("resize", updateFromViewportChange);
    window.visualViewport?.addEventListener("scroll", updateFromViewportChange);
    const timer = window.setTimeout(() => {
      if (searchable && document.activeElement !== searchRef.current) searchRef.current?.focus({ preventScroll: true });
      if (!searchable) menuRef.current?.focus({ preventScroll: true });
    }, 0);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", closeFromOutside);
      document.removeEventListener("keydown", closeFromKeyboard);
      window.removeEventListener("resize", updateFromViewportChange);
      window.removeEventListener("scroll", updateFromViewportChange, true);
      window.visualViewport?.removeEventListener("resize", updateFromViewportChange);
      window.visualViewport?.removeEventListener("scroll", updateFromViewportChange);
    };
  }, [open, searchable]);

  useEffect(() => {
    if (!open || !filteredOptions[activeIndex]) return;
    const activeOption = document.getElementById(`${listboxId}-${activeIndex}`);
    const optionList = activeOption?.parentElement;
    if (!activeOption || !optionList) return;
    if (activeOption.offsetTop < optionList.scrollTop) {
      optionList.scrollTop = activeOption.offsetTop;
    } else if (activeOption.offsetTop + activeOption.offsetHeight > optionList.scrollTop + optionList.clientHeight) {
      optionList.scrollTop = activeOption.offsetTop + activeOption.offsetHeight - optionList.clientHeight;
    }
  }, [activeIndex, filteredOptions, listboxId, open]);

  function openMenu(direction = 0, focusSearch = false) {
    if (disabled) return;
    const selectedIndex = normalizedOptions.findIndex((option) => String(option.value) === String(value ?? ""));
    const nextIndex = selectedIndex >= 0 ? selectedIndex : 0;
    setActiveIndex(Math.max(0, Math.min(normalizedOptions.length - 1, nextIndex + direction)));
    if (focusSearch && searchable) {
      flushSync(() => setOpen(true));
      searchRef.current?.focus({ preventScroll: true });
    } else {
      setOpen(true);
    }
  }

  function closeMenu() {
    setOpen(false);
    setQuery("");
  }

  function selectOption(option) {
    if (option.disabled) return;
    onChange(option.value);
    closeMenu();
    triggerRef.current?.focus();
  }

  function moveActive(offset) {
    if (!filteredOptions.length) return;
    setActiveIndex((current) => {
      let next = current;
      do {
        next = (next + offset + filteredOptions.length) % filteredOptions.length;
      } while (filteredOptions[next]?.disabled && next !== current);
      return next;
    });
  }

  function handleTriggerKeyDown(event) {
    if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      if (open) return;
      openMenu(event.key === "ArrowUp" ? -1 : 0);
    }
  }

  function handleMenuKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(event.key === "ArrowDown" ? 1 : -1);
    } else if ((event.key === "Enter" || (event.key === " " && event.target === menuRef.current)) && filteredOptions[activeIndex]) {
      event.preventDefault();
      selectOption(filteredOptions[activeIndex]);
    } else if (event.key === "Tab") {
      closeMenu();
    }
  }

  return (
    <div className="relative min-w-0">
      <button
        ref={triggerRef}
        type="button"
        className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border bg-[#f9faf8] px-3 text-left text-sm font-semibold shadow-none outline-none transition-[border-color,background-color,box-shadow] duration-150 focus-visible:border-[#217a67] focus-visible:bg-white focus-visible:ring-3 focus-visible:ring-[#217a6720] disabled:cursor-not-allowed disabled:opacity-55 ${open ? "border-[#217a67] bg-white ring-3 ring-[#217a6720]" : "border-[#cbd6ce] hover:border-[#aebfb5] hover:bg-white"}`}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        disabled={disabled}
        onClick={() => open ? closeMenu() : openMenu(0, searchable)}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className={`min-w-0 flex-1 truncate ${selectedOption ? "text-[#1a2825]" : "text-[#84918d]"}`}>{selectedOption?.selectedLabel || selectedOption?.label || placeholder}</span>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-[#66746f] transition-transform duration-150 ${open ? "rotate-180 text-[#217a67]" : ""}`} aria-hidden="true" />
      </button>
      {required && <input className="datePickerNative" tabIndex={-1} value={selectedOption ? "selected" : ""} onChange={() => {}} required />}
      {open && createPortal(
        <div
          ref={menuRef}
          id={listboxId}
          className="fixed z-[1200] flex origin-top flex-col gap-2 overflow-hidden rounded-2xl border border-[#dce4de] bg-white p-2.5 text-[#1a2825] opacity-100 shadow-[0_20px_54px_rgba(18,45,38,0.2)] transition duration-150 starting:-translate-y-1 starting:scale-[0.98] starting:opacity-0 focus:outline-none"
          role="listbox"
          aria-label={ariaLabel}
          aria-activedescendant={filteredOptions[activeIndex] ? `${listboxId}-${activeIndex}` : undefined}
          tabIndex={-1}
          style={position}
          onKeyDown={handleMenuKeyDown}
        >
          {searchable && (
            <label className="relative block shrink-0">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#74817c]" aria-hidden="true" />
              <input ref={searchRef} className="min-h-11 w-full rounded-xl border border-[#cbd6ce] bg-[#f9faf8] !py-2 !pr-12 !pl-10 text-sm text-[#1a2825] outline-none placeholder:text-[#8b9893] focus:border-[#217a67] focus:bg-white focus:ring-3 focus:ring-[#217a6720]" value={query} onChange={(event) => { setQuery(event.target.value); setActiveIndex(0); }} placeholder={searchPlaceholder} aria-label={searchPlaceholder} />
              {query && <button type="button" className="absolute top-1/2 right-1.5 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg border-0 bg-transparent text-[#74817c] hover:bg-[#e7efea] hover:text-[#143e34]" onMouseDown={(event) => event.preventDefault()} onClick={() => { setQuery(""); setActiveIndex(0); searchRef.current?.focus(); }} aria-label="Clear search" title="Clear search"><X className="h-4 w-4" /></button>}
            </label>
          )}
          <div className="grid min-h-0 flex-1 gap-1 overflow-y-auto overscroll-contain pr-0.5 [scrollbar-color:#aebdb6_transparent] [scrollbar-width:thin]">
            {filteredOptions.length ? filteredOptions.map((option, index) => {
              const Icon = option.icon;
              const selected = String(option.value) === String(value ?? "");
              const active = index === activeIndex;
              return (
                <button
                  type="button"
                  id={`${listboxId}-${index}`}
                  key={`${String(option.value)}-${index}`}
                  className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl border-0 px-3 py-2.5 text-left transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 ${selected ? "bg-[#d9eee4] font-bold text-[#143e34]" : active ? "bg-[#eef5f1] text-[#1a2825]" : "bg-transparent text-[#34453f] hover:bg-[#f1f5f2] hover:text-[#143e34]"}`}
                  role="option"
                  aria-selected={selected}
                  disabled={option.disabled}
                  tabIndex={-1}
                  onPointerMove={() => setActiveIndex(index)}
                  onClick={() => selectOption(option)}
                >
                  {Icon && <Icon className={`h-[18px] w-[18px] shrink-0 ${selected ? "text-[#217a67]" : "text-[#74817c]"}`} aria-hidden="true" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{option.label}</span>
                    {(option.code || option.description) && <span className={`mt-0.5 block truncate text-xs font-medium ${selected ? "text-[#327361]" : "text-[#7a8883]"}`}>{[option.code, option.description].filter(Boolean).join(" · ")}</span>}
                  </span>
                </button>
              );
            }) : <p className="m-0 rounded-xl border border-dashed border-[#d5ded7] bg-[#f8faf8] px-3 py-6 text-center text-sm text-[#74817c]">No results found</p>}
          </div>
          {clearable && selectedOption && String(selectedOption.value) !== "" && <button type="button" className="min-h-10 shrink-0 rounded-xl border-0 bg-[#f4f6f4] px-3 text-sm font-bold text-[#52615c] hover:bg-[#e9eeea]" onClick={() => { onChange(""); closeMenu(); }}>Clear selection</button>}
        </div>,
        document.body,
      )}
    </div>
  );
}

function normalizeDropdownOption(option) {
  if (option && typeof option === "object" && !Array.isArray(option)) {
    return { ...option, label: option.label ?? String(option.value ?? "") };
  }
  return { value: option, label: option || "All" };
}

export function Field({ label, value, onChange, type = "text", options, required, minDate, maxDate, disablePast = false, mode = "single", searchable }) {
  if (type === "date") {
    return (
      <div className="field grid gap-1.5">
        <span className="text-[0.68rem] font-extrabold tracking-[0.05em] text-[#5c6c67] uppercase">{label}</span>
        <CalendarPicker value={value} onChange={onChange} required={required} label={label} minDate={minDate} maxDate={maxDate} disablePast={disablePast} mode={mode} />
      </div>
    );
  }

  return (
    <label className="field grid gap-1.5">
      <span className="text-[0.68rem] font-extrabold tracking-[0.05em] text-[#5c6c67] uppercase">{label}</span>
      {options ? (
        <Dropdown value={value} options={options} onChange={onChange} required={required} ariaLabel={label} searchable={searchable ?? options.length > 7} searchPlaceholder={`Search ${label.toLowerCase()}`} />
      ) : (
        <input className="!min-h-11 !w-full !rounded-xl !border !border-[#cbd6ce] !bg-[#f9faf8] !px-3 !text-base !text-[#1a2825] !shadow-none !outline-none focus:!border-[#217a67] focus:!bg-white focus:!ring-3 focus:!ring-[#217a6720] sm:!text-sm" value={value} onChange={(event) => onChange(event.target.value)} type={type} required={required} />
      )}
    </label>
  );
}

export function CalendarPicker({ value, onChange, required, label = "Date", minDate, maxDate, disablePast = false, mode = "single" }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState("calendar");
  const [tempSelection, setTempSelection] = useState(() => parsePickerValue(value, mode));
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(getSelectionAnchor(parsePickerValue(value, mode)) || new Date()));
  const [focusedDate, setFocusedDate] = useState(() => getSelectionAnchor(parsePickerValue(value, mode)) || startOfDay(new Date()));
  const pickerRef = useRef(null);
  const confirmedSelection = parsePickerValue(value, mode);
  const today = startOfDay(new Date());
  const calendarDays = buildCalendarDays(visibleMonth);
  const normalizedMin = parseDateInput(minDate);
  const configuredMax = parseDateInput(maxDate);
  const normalizedMax = configuredMax && (!normalizedMin || configuredMax >= normalizedMin) ? configuredMax : null;
  const effectiveMin = disablePast && (!normalizedMin || today > normalizedMin) ? today : normalizedMin;
  const anchorDate = getSelectionAnchor(tempSelection);
  const yearStart = effectiveMin?.getFullYear() ?? (anchorDate || today).getFullYear() - 100;
  const yearEnd = normalizedMax?.getFullYear() ?? (anchorDate || today).getFullYear() + 100;
  const years = Array.from({ length: Math.max(1, yearEnd - yearStart + 1) }, (_, index) => yearStart + index);

  useEffect(() => {
    if (!open) return;

    function discardAndClose() {
      setTempSelection(parsePickerValue(value, mode));
      setView("calendar");
      setOpen(false);
    }

    function closeOnOutsideClick(event) {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) {
        discardAndClose();
      }
    }

    function closeOnEscape(event) {
      if (event.key === "Escape") {
        discardAndClose();
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [mode, open, value]);

  useEffect(() => {
    if (!open || view !== "year") return;
    const timer = window.setTimeout(() => {
      const yearButton = pickerRef.current?.querySelector(`[data-calendar-year="${visibleMonth.getFullYear()}"]`);
      const yearList = yearButton?.parentElement;
      if (yearButton && yearList) {
        yearList.scrollTop = yearButton.offsetTop - yearList.clientHeight / 2 + yearButton.clientHeight / 2;
        yearButton.focus();
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, view, visibleMonth]);

  function changeMonth(offset) {
    setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() + offset, 1));
  }

  function openPicker() {
    const nextSelection = parsePickerValue(value, mode);
    const nextDate = getSelectionAnchor(nextSelection) || today;
    setTempSelection(nextSelection);
    setVisibleMonth(startOfMonth(nextDate));
    setFocusedDate(nextDate);
    setView("calendar");
    setOpen(true);
  }

  function selectDate(date) {
    const normalizedDate = startOfDay(date);
    if (isDateDisabled(normalizedDate, effectiveMin, normalizedMax)) return;
    setFocusedDate(normalizedDate);
    setVisibleMonth(startOfMonth(normalizedDate));
    if (mode === "range") {
      const current = tempSelection || { start: null, end: null };
      if (!current.start || current.end) {
        setTempSelection({ start: normalizedDate, end: null });
      } else if (normalizedDate < current.start) {
        setTempSelection({ start: normalizedDate, end: current.start });
      } else {
        setTempSelection({ start: current.start, end: normalizedDate });
      }
      return;
    }
    setTempSelection(normalizedDate);
  }

  function cancelSelection() {
    setTempSelection(confirmedSelection);
    setView("calendar");
    setOpen(false);
  }

  function applySelection() {
    if (required && !isSelectionComplete(tempSelection, mode)) return;
    onChange(formatPickerValue(tempSelection, mode));
    setView("calendar");
    setOpen(false);
  }

  function clearSelection() {
    setTempSelection(mode === "range" ? { start: null, end: null } : null);
  }

  function selectToday() {
    if (!isDateDisabled(today, effectiveMin, normalizedMax)) selectDate(today);
  }

  function selectYear(year) {
    setVisibleMonth((month) => new Date(year, month.getMonth(), 1));
    setView("calendar");
  }

  function focusCalendarDate(date) {
    const nextDate = startOfDay(date);
    if (isDateDisabled(nextDate, effectiveMin, normalizedMax)) return;
    setFocusedDate(nextDate);
    setVisibleMonth(startOfMonth(nextDate));
    window.setTimeout(() => {
      pickerRef.current?.querySelector(`[data-calendar-date="${formatDateValue(nextDate)}"]`)?.focus();
    }, 0);
  }

  function handleDayKeyDown(event, date) {
    const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (offsets[event.key]) {
      event.preventDefault();
      focusCalendarDate(addDays(date, offsets[event.key]));
      return;
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const weekdayOffset = event.key === "Home" ? -date.getDay() : 6 - date.getDay();
      focusCalendarDate(addDays(date, weekdayOffset));
    }
  }

  return (
    <div className="datePicker" ref={pickerRef}>
      <button
        type="button"
        className={`datePickerTrigger !flex !min-h-11 !w-full !items-center !justify-between !rounded-xl !border !bg-[#f9faf8] !px-3 !text-sm !font-semibold !text-[#1a2825] !shadow-none hover:!bg-white focus-visible:!border-[#217a67] focus-visible:!ring-3 focus-visible:!ring-[#217a6720] ${open ? "!border-[#217a67] !bg-white !ring-3 !ring-[#217a6720]" : "!border-[#cbd6ce]"}`}
        aria-label={`${label} date`}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => open ? cancelSelection() : openPicker()}
      >
        <span>{formatPickerDisplay(value, mode) || (mode === "range" ? "dd-mm-yyyy → dd-mm-yyyy" : "dd-mm-yyyy")}</span>
        <CalendarDays aria-hidden="true" />
      </button>
      {required && <input className="datePickerNative" tabIndex={-1} value={isSelectionComplete(confirmedSelection, mode) ? "selected" : ""} onChange={() => {}} required />}
      {open && (
        <div className="datePickerPanel !rounded-2xl !border-[#dce4de] !bg-white !shadow-[0_20px_54px_rgba(18,45,38,0.2)]" role="dialog" aria-label={`${label} calendar`}>
          <div className="mb-3 border-b border-[#dce4de] pb-3">
            <span className="block text-[0.65rem] font-extrabold tracking-[0.08em] text-[#66746f] uppercase">{mode === "range" ? "Selected range" : "Selected date"}</span>
            <strong className="mt-1 block min-h-6 text-[1.05rem] text-[#1a2825]">{formatSelectionHeader(tempSelection, mode) || "Select date"}</strong>
          </div>
          <div className="datePickerHeader">
            <button type="button" className="!flex !h-8 !w-auto !min-w-0 !items-center !justify-start !border-0 !bg-transparent !px-0 !text-[#1a2825] hover:!bg-transparent" aria-label={`Choose year, currently ${visibleMonth.getFullYear()}`} onClick={() => setView((current) => current === "year" ? "calendar" : "year")}>
              <strong>{monthFormatter.format(visibleMonth)}</strong>
              <ChevronDown className={`ml-1 h-3 w-3 transition-transform ${view === "year" ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
            <div>
              <button type="button" aria-label="Previous month" onClick={() => changeMonth(-1)} disabled={view === "year"}>
                <ChevronLeft />
              </button>
              <button type="button" aria-label="Next month" onClick={() => changeMonth(1)} disabled={view === "year"}>
                <ChevronRight />
              </button>
            </div>
          </div>
          {view === "year" ? (
            <div className="grid max-h-[246px] grid-cols-3 gap-2 overflow-y-auto py-1 pr-1" role="listbox" aria-label="Choose year">
              {years.map((year) => (
                <button type="button" data-calendar-year={year} className={`min-h-10 rounded-lg border-0 text-sm font-extrabold ${year === visibleMonth.getFullYear() ? "bg-[#087f78] text-white shadow-[0_8px_18px_rgba(8,127,120,0.24)]" : "bg-[#eef8f7] text-[#1a2825] hover:bg-[#dff2f0]"}`} key={year} role="option" aria-selected={year === visibleMonth.getFullYear()} onClick={() => selectYear(year)}>{year}</button>
              ))}
            </div>
          ) : (
            <>
              <div className="datePickerGrid datePickerWeekdays">
                {dayLabels.map((day) => (
                  <span key={day}>{day}</span>
                ))}
              </div>
              <div className="datePickerGrid">
                {calendarDays.map((date) => {
                  const outside = date.getMonth() !== visibleMonth.getMonth();
                  const selected = isDateSelected(date, tempSelection, mode);
                  const inRange = mode === "range" && isDateInRange(date, tempSelection);
                  const current = isSameDay(date, today);
                  const disabled = isDateDisabled(date, effectiveMin, normalizedMax);
                  return (
                    <button
                      type="button"
                      key={formatDateValue(date)}
                      data-calendar-date={formatDateValue(date)}
                      className={`${outside ? "outside" : ""} ${selected ? "selected" : ""} ${current ? "today" : ""} ${inRange && !selected ? "!bg-[#dff2f0] !text-[#075f5a]" : ""} disabled:!cursor-not-allowed disabled:!opacity-35`}
                      aria-label={date.toLocaleDateString("en", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                      aria-pressed={selected}
                      disabled={disabled}
                      tabIndex={isSameDay(date, focusedDate) ? 0 : -1}
                      onClick={() => selectDate(date)}
                      onKeyDown={(event) => handleDayKeyDown(event, date)}
                    >
                      {date.getDate()}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          <div className="datePickerFooter">
            <div>
              <button type="button" onClick={clearSelection}>Clear</button>
              <button type="button" onClick={selectToday} disabled={isDateDisabled(today, effectiveMin, normalizedMax)}>Today</button>
            </div>
            <div>
              <button type="button" onClick={cancelSelection}>Cancel</button>
              <button type="button" className="!bg-[#087f78] !text-white hover:!bg-[#075f5a] disabled:!opacity-40" onClick={applySelection} disabled={required && !isSelectionComplete(tempSelection, mode)}>OK</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function parseDateValue(value) {
  if (!value) return null;
  const [year, month, day] = String(value).split("-").map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return startOfDay(date);
}

function parseDateInput(value) {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return startOfDay(value);
  return parseDateValue(value);
}

function parsePickerValue(value, mode) {
  if (mode !== "range") return parseDateInput(value);
  const start = parseDateInput(Array.isArray(value) ? value[0] : value?.start);
  const end = parseDateInput(Array.isArray(value) ? value[1] : value?.end);
  return { start, end };
}

function formatPickerValue(selection, mode) {
  if (mode !== "range") return selection ? formatDateValue(selection) : "";
  return {
    start: selection?.start ? formatDateValue(selection.start) : "",
    end: selection?.end ? formatDateValue(selection.end) : "",
  };
}

function formatPickerDisplay(value, mode) {
  if (mode !== "range") return value ? formatDisplayDate(value) : "";
  const selection = parsePickerValue(value, mode);
  const start = selection.start ? formatDisplayDate(formatDateValue(selection.start)) : "";
  const end = selection.end ? formatDisplayDate(formatDateValue(selection.end)) : "";
  return start ? `${start}${end ? ` → ${end}` : ""}` : "";
}

function getSelectionAnchor(selection) {
  return selection instanceof Date ? selection : selection?.end || selection?.start || null;
}

function isSelectionComplete(selection, mode) {
  return mode === "range" ? Boolean(selection?.start && selection?.end) : selection instanceof Date;
}

function formatSelectionHeader(selection, mode) {
  if (mode === "range") {
    if (!selection?.start) return "";
    const start = selection.start.toLocaleDateString("en", { month: "short", day: "2-digit" });
    const end = selection.end?.toLocaleDateString("en", { month: "short", day: "2-digit" });
    return end ? `${start} → ${end}` : `${start} → Select end`;
  }
  return selection?.toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" }) || "";
}

function isDateSelected(date, selection, mode) {
  if (mode === "range") return Boolean((selection?.start && isSameDay(date, selection.start)) || (selection?.end && isSameDay(date, selection.end)));
  return Boolean(selection && isSameDay(date, selection));
}

function isDateInRange(date, selection) {
  return Boolean(selection?.start && selection?.end && date > selection.start && date < selection.end);
}

function isDateDisabled(date, minDate, maxDate) {
  const day = startOfDay(date);
  return Boolean((minDate && day < minDate) || (maxDate && day > maxDate));
}

function formatDateValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(value) {
  const date = parseDateValue(value);
  if (!date) return value;
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}-${month}-${date.getFullYear()}`;
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date, amount) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

function buildCalendarDays(month) {
  const start = new Date(month.getFullYear(), month.getMonth(), 1);
  start.setDate(start.getDate() - start.getDay());
  return Array.from({ length: 42 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index));
}

function isSameDay(left, right) {
  return left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth() && left.getDate() === right.getDate();
}

export function TextArea({ label, value, onChange, placeholder = "" }) {
  return (
    <label className="field span2 grid gap-1.5">
      <span className="text-[0.68rem] font-extrabold tracking-[0.05em] text-[#5c6c67] uppercase">{label}</span>
      <textarea className="!min-h-24 !w-full !rounded-xl !border !border-[#cbd6ce] !bg-[#f9faf8] !px-3 !py-2.5 !text-base !text-[#1a2825] !shadow-none !outline-none placeholder:!text-[#8b9893] focus:!border-[#217a67] focus:!bg-white focus:!ring-3 focus:!ring-[#217a6720] sm:!text-sm" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </label>
  );
}

export function UploadField({ label, value, onChange, onUpload, uploading, showPreview = true }) {
  return (
    <label className="field span2">
      <span>{label}</span>
      <div className="uploadRow">
        {showPreview && (
          <div className="uploadPreviewShell">
            {value ? (
              <img src={value} alt="" />
            ) : (
              <div className="uploadPreview">
                <ImageIcon />
                <span>No photo</span>
              </div>
            )}
          </div>
        )}
        <div className="uploadDrop">
          <strong>{uploading ? "Uploading..." : "Choose image"}</strong>
          <p>Upload a clear photo or paste an image URL below.</p>
          <input type="file" accept="image/*" onChange={(event) => onUpload(event.target.files?.[0])} disabled={uploading} />
        </div>
      </div>
    </label>
  );
}

export function Pill({ children }) {
  return <span className={`pill ${String(children).replaceAll(" ", "").toLowerCase()}`}>{children}</span>;
}

export function Stat({ label, value }) {
  return (
    <article className="glass stat">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

export function StatWithIcon({ label, value, icon: Icon = ChartLine, tone = "green" }) {
  return (
    <article className={`glass stat metricCard ${tone} !min-h-[122px] !overflow-hidden !rounded-2xl !border-[#dce4de] !bg-white !p-4 !shadow-[0_8px_24px_rgba(24,48,41,0.07)]`}>
      <div>
        <Icon />
        <span>{label}</span>
      </div>
      <strong>{value}</strong>
    </article>
  );
}

export function Title({ title }) {
  if (!title) return null;

  return (
    <div className="sectionTitle span2">
      <div>
        <h2>{title}</h2>
      </div>
    </div>
  );
}

export function DataPanel({ title, empty, children, contentClassName = "recordGrid" }) {
  const hasRows = Array.isArray(children) ? children.length > 0 : Boolean(children);
  return (
    <section className="glass panel !min-w-0 !overflow-visible !rounded-[18px] !border-[#dce4de] !bg-white !p-3.5 !shadow-[0_8px_24px_rgba(24,48,41,0.07)] sm:!p-5">
      <Title eyebrow="Live records" title={title} />
      <div className={contentClassName}>{hasRows ? children : <p className="emptyText">{empty}</p>}</div>
    </section>
  );
}

export function RecordActions({ viewHref, onEdit, onDelete, actions = [], label = "Record actions", triggerClassName = "", triggerIcon }) {
  const items = [
    ...actions,
    ...(viewHref ? [{ label: "View details", href: viewHref, icon: Eye }] : []),
    ...(onEdit ? [{ label: "Edit", onSelect: onEdit, icon: Pencil }] : []),
    ...(onDelete ? [{ label: "Delete", onSelect: onDelete, icon: Trash2, danger: true }] : []),
  ];

  if (!items.length) return null;
  return <ActionMenu items={items} label={label} triggerClassName={triggerClassName} triggerIcon={triggerIcon} />;
}

export function ActionMenu({ items, label = "Actions", triggerClassName = "", triggerIcon: TriggerIcon = EllipsisVertical }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const width = 196;
    const estimatedHeight = Math.min(items.length * 44 + 16, 280);
    const left = Math.max(10, Math.min(window.innerWidth - width - 10, rect.right - width));
    const top = rect.bottom + estimatedHeight + 12 > window.innerHeight
      ? Math.max(10, rect.top - estimatedHeight - 8)
      : rect.bottom + 8;
    setPosition({ top, left });
  }, [items.length, open]);

  useEffect(() => {
    if (!open) return;

    function closeFromOutside(event) {
      if (triggerRef.current?.contains(event.target) || menuRef.current?.contains(event.target)) return;
      setOpen(false);
    }

    function closeFromKeyboard(event) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    function closeFromViewportChange() {
      setOpen(false);
    }

    document.addEventListener("pointerdown", closeFromOutside);
    document.addEventListener("keydown", closeFromKeyboard);
    window.addEventListener("resize", closeFromViewportChange);
    window.addEventListener("scroll", closeFromViewportChange, true);
    return () => {
      document.removeEventListener("pointerdown", closeFromOutside);
      document.removeEventListener("keydown", closeFromKeyboard);
      window.removeEventListener("resize", closeFromViewportChange);
      window.removeEventListener("scroll", closeFromViewportChange, true);
    };
  }, [open]);

  function selectAction(item) {
    setOpen(false);
    item.onSelect?.();
  }

  return (
    <div className="flex justify-end">
      <button
        ref={triggerRef}
        type="button"
        className={`grid h-11 w-11 place-items-center rounded-xl border bg-white text-[#52615c] transition-colors hover:border-[#97b7aa] hover:bg-[#edf6f1] hover:text-[#143e34] sm:h-[38px] sm:w-[38px] sm:rounded-[11px] ${open ? "border-[#97b7aa] bg-[#edf6f1] text-[#143e34]" : "border-[#cbd6ce]"} ${triggerClassName}`}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <TriggerIcon />
      </button>
      {open && createPortal(
        <div ref={menuRef} className="fixed z-[1000] grid w-[196px] gap-[3px] rounded-[14px] border border-[#dce4de] bg-white p-[7px] shadow-[0_20px_54px_rgba(18,45,38,0.2)]" role="menu" aria-label={label} style={{ top: position.top, left: position.left }}>
          {items.map((item) => {
            const Icon = item.icon;
            const content = <>{Icon && <Icon aria-hidden="true" />}<span>{item.label}</span></>;
            return item.href ? (
              <Link key={`${item.label}-${item.href}`} href={item.href} role="menuitem" className={`flex min-h-10 items-center gap-2.5 rounded-[9px] px-2.5 text-left text-[0.82rem] font-semibold no-underline hover:bg-[#eef5f1] ${item.danger ? "text-[#b5423c]" : "text-[#1a2825]"}`} onClick={() => setOpen(false)}>{content}</Link>
            ) : (
              <button key={item.label} type="button" role="menuitem" className={`flex min-h-10 items-center gap-2.5 rounded-[9px] border-0 bg-transparent px-2.5 text-left text-[0.82rem] font-semibold hover:bg-[#eef5f1] ${item.danger ? "text-[#b5423c]" : "text-[#1a2825]"}`} onClick={() => selectAction(item)}>{content}</button>
            );
          })}
        </div>,
        document.body,
      )}
    </div>
  );
}

export function DetailGrid({ rows, title = "Record information", eyebrow = "Details" }) {
  return (
    <section className="min-w-0 rounded-[22px] border border-slate-200/90 bg-white p-4 sm:p-5 lg:p-6">
      <div className="mb-4">
        <p className="m-0 text-xs font-bold uppercase tracking-[0.16em] text-teal-700">{eyebrow}</p>
        <h2 className="mt-1 mb-0 text-xl font-bold text-slate-950">{title}</h2>
      </div>
      <div className="!grid !min-w-0 !grid-cols-1 !gap-3 sm:!grid-cols-2 xl:!grid-cols-3">
        {rows.filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== "").map(([label, value]) => (
          <div className="detailItem !col-auto !grid !min-h-0 !gap-2 !rounded-2xl !border !border-slate-200/90 !bg-slate-50/60 !p-4 !shadow-none before:!hidden hover:!translate-y-0 hover:!border-slate-200/90 hover:!shadow-none" key={label}>
            <span className="!m-0 !text-[11px] !font-bold !tracking-[0.14em] !text-slate-500 !uppercase">{label}</span>
            <b className="!min-w-0 !break-words !text-sm !leading-6 !font-semibold !text-slate-900">{value}</b>
          </div>
        ))}
      </div>
    </section>
  );
}

export function DetailPage({ eyebrow, title, recordId, status, children }) {
  return (
    <div className="grid min-w-0 gap-4 lg:gap-5">
      <section className="min-w-0 rounded-[22px] border border-slate-200/90 bg-white p-4 sm:p-5 lg:p-6">
        <p className="m-0 text-xs font-bold uppercase tracking-[0.16em] text-teal-700">{eyebrow}</p>
        <div className="mt-2 flex min-w-0 items-start justify-between gap-3 sm:items-center">
          <div className="min-w-0">
            <h1 className="m-0 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">{title}</h1>
            {recordId && <span className="mt-2 inline-flex max-w-full rounded-xl bg-teal-100 px-3 py-1.5 text-sm font-extrabold text-teal-900"><span className="truncate">{recordId}</span></span>}
          </div>
          {status && <Pill>{status}</Pill>}
        </div>
      </section>
      {children}
    </div>
  );
}

export function Modal({ title, subtitle, children, onClose, className = "", compact = false }) {
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  return (
    <div className={`modalBackdrop !fixed !inset-0 !z-[100] !grid !overflow-hidden !overscroll-contain !bg-[#0d1e1a94] !backdrop-blur-[5px] ${compact ? "!place-items-center !p-3 sm:!p-5" : "!place-items-end !p-0 sm:!place-items-center sm:!p-5"}`} role="presentation" onMouseDown={onClose}>
      <section className={`glass modalPanel !flex !min-w-0 !flex-col !overflow-hidden !overscroll-contain !border-0 !bg-white !p-0 !shadow-[0_28px_80px_rgba(8,28,22,0.28)] ${compact ? "!h-auto !max-h-[calc(100dvh-24px)] !w-full !max-w-[460px] !rounded-[22px]" : "!h-dvh !max-h-dvh !w-full !max-w-5xl !rounded-none sm:!h-auto sm:!max-h-[90dvh] sm:!w-[calc(100%-32px)] sm:!rounded-[22px]"} ${className}`.trim()} role="dialog" aria-modal="true" aria-labelledby="modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modalHeader !z-[3] !m-0 !flex !shrink-0 !items-start !justify-between !gap-4 !border-b !border-[#dce4de] !bg-white !px-4 !py-4 sm:!px-5 lg:!px-6">
          <div id="modal-title" className="min-w-0"><Title title={title} />{subtitle && <p className="mt-1 mb-0 text-sm leading-5 text-[#66746f]">{subtitle}</p>}</div>
          <button type="button" className="closeButton !grid !h-10 !w-10 !place-items-center !rounded-xl !border-0 !bg-[#f1f4f1] !text-[#52615c] hover:!bg-[#e4ebe6]" aria-label="Close modal" onClick={onClose}>
            <X />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5 sm:py-5 lg:px-6">{children}</div>
      </section>
    </div>
  );
}

export function ConfirmationDialog({
  title,
  message,
  details,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    if (confirming) return;
    setError("");
    setConfirming(true);
    try {
      await onConfirm();
    } catch (confirmError) {
      setError(confirmError?.message || "Unable to complete this action.");
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div className="modalBackdrop !fixed !inset-0 !z-[110] !grid !place-items-end !bg-[#0d1e1a94] !p-0 !backdrop-blur-[5px] sm:!place-items-center sm:!p-5" role="presentation" onMouseDown={onCancel}>
      <section className="glass confirmPanel !grid !w-full !max-w-[440px] !gap-4 !rounded-t-[24px] !rounded-b-none !border-0 !bg-white !p-5 !shadow-[0_28px_80px_rgba(8,28,22,0.28)] sm:!rounded-[22px] sm:!p-6" role="dialog" aria-modal="true" aria-labelledby="confirm-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="confirmIcon !grid !h-12 !w-12 !place-items-center !rounded-2xl !bg-[#fff1ed] !text-xl !text-[#b5462e]">
          <TriangleAlert />
        </div>
        <div className="confirmCopy !grid !gap-2">
          <h2 className="!m-0 !text-xl !font-[760] !tracking-[-0.025em] !text-[#1a2825]" id="confirm-title">{title}</h2>
          <p className="!m-0 !text-sm !leading-6 !text-[#66746f]">{message}</p>
          {details && <b className="!rounded-xl !bg-[#f3f6f3] !px-3 !py-2.5 !text-sm !text-[#1a2825]">{details}</b>}
        </div>
        {error && <FormAlert>{error}</FormAlert>}
        <div className="confirmActions !grid !grid-cols-1 !gap-2.5 min-[380px]:!grid-cols-2">
          <button type="button" className="secondaryButton" onClick={onCancel} disabled={confirming}>
            <X />
            <span>{cancelLabel}</span>
          </button>
          <LoadingButton type="button" className="dangerConfirmButton" onClick={confirm} loading={confirming}>
            <Trash2 />
            <span>{confirmLabel}</span>
          </LoadingButton>
        </div>
      </section>
    </div>
  );
}

export function TransactionList({
  rows,
  empty,
  actionLabel,
  onAction,
  title = "Equipment movement",
  canAction,
  getViewHref,
  onEdit,
  onDelete,
}) {
  const hasAction = Boolean(actionLabel && onAction);
  const hasRowActions = Boolean(hasAction || getViewHref || onEdit || onDelete);

  return (
    <section className="glass panel !min-w-0 !rounded-[20px] !border !border-[#dce4de] !bg-white !p-3.5 !shadow-[0_14px_40px_rgba(24,48,41,0.07)] sm:!rounded-[22px] sm:!p-5">
      <Title eyebrow="Transactions" title={title} />
      {rows.length ? (
        <div className="mt-4 grid gap-3 md:gap-0">
          <div className="hidden grid-cols-[minmax(120px,0.9fr)_minmax(135px,1fr)_minmax(150px,1.25fr)_minmax(95px,0.7fr)_auto] items-center gap-4 border-y border-[#dce4de] bg-[#f5f8f5] px-2 py-2.5 text-[0.62rem] font-extrabold tracking-[0.07em] text-[#74817c] uppercase md:grid">
            <span>Transaction</span><span>Borrower</span><span>Equipment</span><span>Status</span><span className="sr-only">Actions</span>
          </div>
          {rows.map((transaction) => {
            const showAction = hasAction && (!canAction || canAction(transaction));
            const productCount = transaction.items?.length || 1;
            return (
              <article className="group relative min-w-0 rounded-[18px] border border-[#dce4de] bg-[#fbfcfa] p-4 transition hover:border-[#bad2c7] md:grid md:grid-cols-[minmax(120px,0.9fr)_minmax(135px,1fr)_minmax(150px,1.25fr)_minmax(95px,0.7fr)_auto] md:items-center md:gap-4 md:rounded-none md:border-x-0 md:border-t-0 md:bg-white md:px-2 md:py-3.5 md:hover:bg-[#f8fbf9]" key={transaction.id}>
                <div className="md:hidden">
                  <div className="flex min-w-0 items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <span className="block truncate text-[0.67rem] font-extrabold tracking-[0.09em] text-[#217a67] uppercase">{transaction.transactionId}</span>
                      <strong className="mt-1 block truncate text-base text-[#1a2825]">{transaction.borrowerName}</strong>
                      <small className="block truncate text-xs text-[#74817c]">{transaction.borrowerPhone || "No phone recorded"}</small>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5 min-[380px]:flex-row min-[380px]:items-center">
                      <Pill>{transaction.status}</Pill>
                      {hasRowActions && (
                        <RecordActions
                          viewHref={getViewHref?.(transaction)}
                          onEdit={onEdit ? () => onEdit(transaction) : undefined}
                          onDelete={onDelete ? () => onDelete(transaction) : undefined}
                          actions={showAction ? [{ label: actionLabel, icon: Check, onSelect: () => onAction(transaction) }] : []}
                          label={`Actions for ${transaction.transactionId}`}
                        />
                      )}
                    </div>
                  </div>
                  <div className="mt-4 rounded-2xl border border-[#e3e9e4] bg-white px-3.5 py-3">
                    <span className="block truncate text-sm font-bold text-[#273833]">{transaction.equipmentName}</span>
                    <span className="mt-1 block truncate text-xs text-[#74817c]">{transaction.inventoryCode}{productCount > 1 ? ` + ${productCount - 1} more` : ""}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#e3e9e4] pt-3 text-xs">
                    <span className="grid gap-1 text-[#74817c]">Issued <b className="truncate font-bold text-[#34453f]">{formatDate(transaction.transactionDate)}</b></span>
                    <span className="grid gap-1 text-[#74817c]">Returned <b className="truncate font-bold text-[#34453f]">{formatDate(transaction.returnDate) || "Pending"}</b></span>
                  </div>
                </div>

                <div className="hidden min-w-0 md:block"><b className="block truncate text-sm text-[#1a2825]">{transaction.transactionId}</b><span className="mt-1 block truncate text-xs text-[#74817c]">{formatDate(transaction.transactionDate)}</span></div>
                <div className="hidden min-w-0 md:block"><b className="block truncate text-sm text-[#273833]">{transaction.borrowerName}</b><span className="mt-1 block truncate text-xs text-[#74817c]">{transaction.borrowerPhone || "No phone"}</span></div>
                <div className="hidden min-w-0 md:block"><b className="block truncate text-sm text-[#273833]">{transaction.equipmentName}</b><span className="mt-1 block truncate text-xs text-[#74817c]">{transaction.inventoryCode}{productCount > 1 ? ` + ${productCount - 1} more` : ""}</span></div>
                <div className="hidden min-w-0 md:block"><Pill>{transaction.status}</Pill><span className="mt-1.5 block truncate text-[0.68rem] text-[#74817c]">{formatDate(transaction.returnDate) || "Pending return"}</span></div>
                <div className="hidden md:block">
                  {hasRowActions && (
                    <RecordActions
                      viewHref={getViewHref?.(transaction)}
                      onEdit={onEdit ? () => onEdit(transaction) : undefined}
                      onDelete={onDelete ? () => onDelete(transaction) : undefined}
                      actions={showAction ? [{ label: actionLabel, icon: Check, onSelect: () => onAction(transaction) }] : []}
                      label={`Actions for ${transaction.transactionId}`}
                    />
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="emptyText !mt-4 !rounded-2xl !border !border-dashed !border-[#cfdad2] !bg-[#f8faf8] !p-8 !text-center !text-sm !text-[#74817c]">{empty}</p>
      )}
    </section>
  );
}

export const ActionIcons = {
  add: Plus,
  check: Check,
};
