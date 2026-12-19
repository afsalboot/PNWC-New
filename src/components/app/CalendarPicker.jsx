"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Popover } from "./Popover";

const monthFormatter = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" });
const dayLabels = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

/**
 * Date or date-range picker. Values are `yyyy-mm-dd` strings; range mode uses
 * `{ start, end }`. Selection is staged until the user presses "Apply".
 */
export function CalendarPicker({ value, onChange, required, label = "Date", minDate, maxDate, disablePast = false, mode = "single" }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState("calendar");
  const [tempSelection, setTempSelection] = useState(() => parsePickerValue(value, mode));
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(getSelectionAnchor(parsePickerValue(value, mode)) || new Date()));
  const [focusedDate, setFocusedDate] = useState(() => getSelectionAnchor(parsePickerValue(value, mode)) || startOfDay(new Date()));
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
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
  const displayValue = formatPickerDisplay(value, mode);
  const hasValue = mode === "range" ? Boolean(confirmedSelection?.start || confirmedSelection?.end) : Boolean(confirmedSelection);

  useEffect(() => {
    if (!open || view !== "year") return undefined;
    const timer = window.setTimeout(() => {
      const yearButton = panelRef.current?.querySelector(`[data-calendar-year="${visibleMonth.getFullYear()}"]`);
      yearButton?.scrollIntoView({ block: "center" });
      yearButton?.focus({ preventScroll: true });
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

  function closePicker() {
    setTempSelection(confirmedSelection);
    setView("calendar");
    setOpen(false);
  }

  function selectDate(date) {
    const normalizedDate = startOfDay(date);
    if (isDateDisabled(normalizedDate, effectiveMin, normalizedMax)) return;
    setFocusedDate(normalizedDate);
    setVisibleMonth(startOfMonth(normalizedDate));
    if (mode === "range") {
      const current = tempSelection || { start: null, end: null };
      if (!current.start || current.end) setTempSelection({ start: normalizedDate, end: null });
      else if (normalizedDate < current.start) setTempSelection({ start: normalizedDate, end: current.start });
      else setTempSelection({ start: current.start, end: normalizedDate });
      return;
    }
    setTempSelection(normalizedDate);
  }

  function applySelection() {
    if (required && !isSelectionComplete(tempSelection, mode)) return;
    onChange(formatPickerValue(tempSelection, mode));
    setView("calendar");
    setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  }

  function clearSelection() {
    setTempSelection(mode === "range" ? { start: null, end: null } : null);
  }

  function clearValue(event) {
    event.stopPropagation();
    onChange(formatPickerValue(mode === "range" ? { start: null, end: null } : null, mode));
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
      panelRef.current?.querySelector(`[data-calendar-date="${formatDateValue(nextDate)}"]`)?.focus();
    }, 0);
  }

  function handleDayKeyDown(event, date) {
    const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (offsets[event.key]) {
      event.preventDefault();
      focusCalendarDate(addDays(date, offsets[event.key]));
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      focusCalendarDate(addDays(date, event.key === "Home" ? -date.getDay() : 6 - date.getDay()));
    }
  }

  return (
    <div className="relative min-w-0">
      <div className="relative">
        <button
          ref={triggerRef}
          type="button"
          className="input flex items-center gap-2.5 pr-10 text-left"
          data-open={open}
          aria-label={`${label}${displayValue ? `: ${displayValue}` : ""}`}
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => (open ? closePicker() : openPicker())}
        >
          <CalendarDays className="size-4 shrink-0 text-muted" aria-hidden="true" />
          <span className={`min-w-0 flex-1 truncate ${displayValue ? "text-ink" : "text-faint"}`}>
            {displayValue || (mode === "range" ? "Any date" : "Select date")}
          </span>
        </button>
        {hasValue && !required && (
          <button type="button" className="btn btn-ghost btn-icon btn-sm absolute top-1/2 right-1 size-8 min-h-8 -translate-y-1/2" onClick={clearValue} aria-label={`Clear ${label}`}>
            <X />
          </button>
        )}
        {!hasValue && <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />}
      </div>
      {required && <input className="native-required" tabIndex={-1} value={isSelectionComplete(confirmedSelection, mode) ? "selected" : ""} onChange={() => {}} required aria-hidden="true" />}

      <Popover open={open} anchorRef={triggerRef} onClose={closePicker} title={label} width={328} maxHeight={520} panelRef={panelRef} role="dialog" aria-label={`${label} calendar`} className="sm:p-3">
        <div className="mb-2 rounded-xl bg-subtle px-3 py-2.5">
          <span className="block text-xs font-medium text-muted">{mode === "range" ? "Selected range" : "Selected date"}</span>
          <strong className="mt-0.5 block min-h-6 text-base font-semibold text-ink">{formatSelectionHeader(tempSelection, mode) || "Nothing selected"}</strong>
        </div>

        <div className="mb-1 flex items-center justify-between gap-2">
          <button type="button" className="btn btn-ghost btn-sm -ml-1 px-2 text-ink" aria-label={`Choose year, currently ${visibleMonth.getFullYear()}`} onClick={() => setView((current) => (current === "year" ? "calendar" : "year"))}>
            <span className="text-[0.95rem] font-semibold">{monthFormatter.format(visibleMonth)}</span>
            <ChevronDown className={`transition-transform ${view === "year" ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
          <div className="flex gap-1">
            <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label="Previous month" onClick={() => changeMonth(-1)} disabled={view === "year"}><ChevronLeft /></button>
            <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label="Next month" onClick={() => changeMonth(1)} disabled={view === "year"}><ChevronRight /></button>
          </div>
        </div>

        {view === "year" ? (
          <div className="grid max-h-[264px] grid-cols-4 gap-1.5 overflow-y-auto p-0.5" role="listbox" aria-label="Choose year">
            {years.map((year) => {
              const selected = year === visibleMonth.getFullYear();
              return (
                <button type="button" data-calendar-year={year} key={year} role="option" aria-selected={selected} onClick={() => selectYear(year)}
                  className={`min-h-10 rounded-lg text-sm font-semibold ${selected ? "bg-brand-900 text-white" : year === today.getFullYear() ? "bg-brand-50 text-brand-900 hover:bg-brand-100" : "text-ink-soft hover:bg-subtle"}`}>
                  {year}
                </button>
              );
            })}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-7 text-center">
              {dayLabels.map((day) => <span key={day} className="py-1.5 text-xs font-semibold text-faint">{day}</span>)}
            </div>
            <div className="grid grid-cols-7 gap-y-0.5">
              {calendarDays.map((date) => {
                const outside = date.getMonth() !== visibleMonth.getMonth();
                const selected = isDateSelected(date, tempSelection, mode);
                const inRange = mode === "range" && isDateInRange(date, tempSelection);
                const current = isSameDay(date, today);
                const disabled = isDateDisabled(date, effectiveMin, normalizedMax);
                return (
                  <div key={formatDateValue(date)} className={`grid place-items-center ${inRange ? "bg-brand-50" : ""}`}>
                    <button
                      type="button"
                      data-calendar-date={formatDateValue(date)}
                      className={`grid size-10 place-items-center rounded-full text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-30 sm:size-9 ${
                        selected
                          ? "bg-brand-900 font-semibold text-white"
                          : inRange
                            ? "font-medium text-brand-900 hover:bg-brand-100"
                            : `${outside ? "text-faint" : "text-ink"} hover:bg-subtle ${current ? "font-bold text-brand-700 ring-1 ring-brand-300 ring-inset" : ""}`
                      }`}
                      aria-label={date.toLocaleDateString("en", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                      aria-pressed={selected}
                      aria-current={current ? "date" : undefined}
                      disabled={disabled}
                      tabIndex={isSameDay(date, focusedDate) ? 0 : -1}
                      onClick={() => selectDate(date)}
                      onKeyDown={(event) => handleDayKeyDown(event, date)}
                    >
                      {date.getDate()}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
          <div className="flex gap-1">
            <button type="button" className="btn btn-ghost btn-sm px-2.5" onClick={clearSelection}>Clear</button>
            <button type="button" className="btn btn-ghost btn-sm px-2.5" onClick={selectToday} disabled={isDateDisabled(today, effectiveMin, normalizedMax)}>Today</button>
          </div>
          <div className="flex gap-1.5">
            <button type="button" className="btn btn-secondary btn-sm" onClick={closePicker}>Cancel</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={applySelection} disabled={required && !isSelectionComplete(tempSelection, mode)}>Apply</button>
          </div>
        </div>
      </Popover>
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
  return start ? `${start}${end ? ` – ${end}` : ""}` : "";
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
    const start = selection.start.toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });
    const end = selection.end?.toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });
    return end ? `${start} – ${end}` : `${start} – pick an end date`;
  }
  return selection?.toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) || "";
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
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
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
