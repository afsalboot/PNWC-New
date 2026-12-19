"use client";

import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Check, ChevronDown, ImagePlus, Minus, Plus, Search, TriangleAlert, Trash2, X } from "lucide-react";
import { Popover } from "./Popover";
import { CalendarPicker } from "./CalendarPicker";

const FormPendingContext = createContext(false);

/** Form wrapper that tracks pending state and shows thrown errors inline. */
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
      setError(submitError?.message || "Unable to save these changes. Check the form and try again.");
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

const alertTones = {
  danger: "border-rose-200 bg-rose-50 text-rose-800",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  success: "border-brand-200 bg-brand-50 text-brand-800",
};

export function FormAlert({ children, tone = "danger", className = "" }) {
  return (
    <div className={`col-span-full flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-medium leading-5 ${alertTones[tone] || alertTones.danger} ${className}`} role={tone === "danger" ? "alert" : "status"}>
      {tone === "success" ? <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> : <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
      <span className="min-w-0">{children}</span>
    </div>
  );
}

/**
 * Button with a centered spinner. Inside an AsyncForm it picks up the form's
 * pending state automatically; pass `loading` to control it directly.
 */
export function LoadingButton({ loading, children, disabled, variant = "primary", className = "", type = "submit", ...props }) {
  const formPending = useContext(FormPendingContext);
  const isLoading = loading ?? formPending;

  return (
    <button {...props} type={type} className={`btn btn-${variant} ${className}`} disabled={disabled || isLoading} aria-busy={isLoading}>
      <span className={`inline-flex min-w-0 items-center justify-center gap-2 ${isLoading ? "invisible" : ""}`}>{children}</span>
      {isLoading && (
        <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
          <span className="size-[1.1rem] animate-spin rounded-full border-2 border-current border-r-transparent" />
        </span>
      )}
    </button>
  );
}

/** Label + control wrapper used by every form field. */
export function FieldShell({ label, htmlFor, required, hint, error, messageId, className = "", children, as: Element = "div" }) {
  return (
    <Element className={`grid min-w-0 content-start gap-1.5 ${className}`}>
      {label && (
        <label className="label" htmlFor={htmlFor}>
          {label}
          {required && <span className="ml-0.5 text-rose-600" aria-hidden="true">*</span>}
        </label>
      )}
      {children}
      {error ? <span id={messageId} className="text-xs font-medium text-rose-700" role="alert">{error}</span> : hint ? <span id={messageId} className="text-xs text-muted">{hint}</span> : null}
    </Element>
  );
}

export function Field({
  label,
  value,
  onChange,
  type = "text",
  options,
  required,
  minDate,
  maxDate,
  disablePast = false,
  mode = "single",
  searchable,
  placeholder,
  emptyLabel,
  hint,
  error,
  className = "",
  ...inputProps
}) {
  const id = useId();

  if (type === "date") {
    return (
      <FieldShell label={label} required={required} hint={hint} error={error} className={className}>
        <CalendarPicker value={value} onChange={onChange} required={required} label={label} minDate={minDate} maxDate={maxDate} disablePast={disablePast} mode={mode} />
      </FieldShell>
    );
  }

  if (options) {
    return (
      <FieldShell label={label} required={required} hint={hint} error={error} className={className}>
        <Dropdown value={value} options={options} onChange={onChange} required={required} ariaLabel={label} placeholder={placeholder} emptyLabel={emptyLabel} searchable={searchable ?? options.length > 7} searchPlaceholder={`Search ${String(label || "options").toLowerCase()}`} />
      </FieldShell>
    );
  }

  return (
    <FieldShell label={label} htmlFor={id} required={required} hint={hint} error={error} messageId={`${id}-message`} className={className}>
      <input
        id={id}
        aria-describedby={error || hint ? `${id}-message` : undefined}
        className="input"
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        type={type}
        required={required}
        placeholder={placeholder}
        inputMode={type === "number" ? "numeric" : undefined}
        aria-invalid={error ? true : undefined}
        {...inputProps}
      />
    </FieldShell>
  );
}

/** Read-only value styled like an input (e.g. "Issued by" = signed-in user). */
export function ReadOnlyField({ label, children, className = "" }) {
  return (
    <FieldShell label={label} className={className}>
      <div className="input flex items-center truncate" aria-readonly="true">{children}</div>
    </FieldShell>
  );
}

export function TextArea({ label, value, onChange, placeholder = "", hint, className = "col-span-full" }) {
  const id = useId();
  return (
    <FieldShell label={label} htmlFor={id} hint={hint} className={className}>
      <textarea id={id} className="input" value={value ?? ""} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} rows={3} />
    </FieldShell>
  );
}

/** Whole-number field with large − / + buttons; typing still works. */
export function StepperField({ label, value, onChange, min = 0, max = 10_000, hint, error, disabled, className = "" }) {
  const id = useId();
  const numeric = Number(value);
  const valid = value !== "" && Number.isFinite(numeric);
  const step = (change) => onChange(String(Math.min(max, Math.max(min, (valid ? numeric : min) + change))));
  return (
    <FieldShell label={label} htmlFor={id} hint={hint} error={error} messageId={`${id}-message`} className={className}>
      <div className={`flex h-12 w-full max-w-52 min-w-0 items-center overflow-hidden rounded-control border bg-surface ${error ? "border-rose-300" : "border-line-strong"}`}>
        <button type="button" className="grid h-full w-11 shrink-0 place-items-center text-ink-soft hover:bg-subtle disabled:opacity-35 sm:w-12" aria-label={`Decrease ${String(label).toLowerCase()}`} disabled={disabled || (valid && numeric <= min)} onClick={() => step(-1)}><Minus className="size-4" /></button>
        <input id={id} className="h-full min-w-0 flex-1 border-x border-line bg-transparent text-center text-base font-semibold text-ink tabular-nums outline-none" type="number" inputMode="numeric" min={min} max={max} step="1" value={value} disabled={disabled} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-message` : undefined} onChange={(event) => onChange(event.target.value)} required />
        <button type="button" className="grid h-full w-11 shrink-0 place-items-center text-ink-soft hover:bg-subtle disabled:opacity-35 sm:w-12" aria-label={`Increase ${String(label).toLowerCase()}`} disabled={disabled || (valid && numeric >= max)} onClick={() => step(1)}><Plus className="size-4" /></button>
      </div>
    </FieldShell>
  );
}

/**
 * A short list of options as tappable chips (a radio group). Options are
 * strings or { value, label, tone } where tone is a class list for the
 * selected chip.
 */
export function ChoiceField({ label, value, options, onChange, hint, className = "" }) {
  const id = useId();
  return (
    <FieldShell as="fieldset" label={null} hint={hint} messageId={`${id}-message`} className={`m-0 border-0 p-0 ${className}`}>
      <legend className="label mb-1.5 p-0">{label}</legend>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-describedby={hint ? `${id}-message` : undefined}>
        {options.map((option) => {
          const item = typeof option === "string" ? { value: option, label: option } : option;
          const selected = item.value === value;
          return (
            <label key={item.value} className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors has-focus-visible:ring-2 has-focus-visible:ring-brand-300 ${selected ? item.tone || "border-brand-600 bg-brand-50 text-brand-900" : "border-line-strong bg-surface text-ink-soft hover:border-brand-300 hover:bg-subtle"}`}>
              <input className="sr-only" type="radio" name={id} value={item.value} checked={selected} onChange={() => onChange(item.value)} />
              {selected && <Check className="size-3.5" aria-hidden="true" />}
              {item.label}
            </label>
          );
        })}
      </div>
    </FieldShell>
  );
}

export function UploadField({ label, value, onChange, onUpload, uploading }) {
  const inputRef = useRef(null);

  return (
    <FieldShell label={label} className="col-span-full">
      <div className="flex min-w-0 items-center gap-4 rounded-2xl border border-dashed border-line-strong bg-subtle p-3 sm:p-4">
        <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-surface text-faint">
          {value ? <img src={value} alt="" className="size-full object-cover" /> : <ImagePlus className="size-7" aria-hidden="true" />}
        </div>
        <div className="grid min-w-0 gap-2">
          <p className="m-0 text-sm text-muted">{uploading ? "Uploading photo…" : value ? "Photo added. You can replace or remove it." : "Add a clear photo so the team can recognise this item."}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
              <ImagePlus />
              <span>{value ? "Replace" : "Choose photo"}</span>
            </button>
            {value && !uploading && (
              <button type="button" className="btn btn-ghost btn-sm text-rose-700" onClick={() => onChange("")}>
                <Trash2 />
                <span>Remove</span>
              </button>
            )}
          </div>
        </div>
        <input
          ref={inputRef}
          className="sr-only"
          type="file"
          accept="image/*"
          tabIndex={-1}
          onChange={(event) => {
            onUpload(event.target.files?.[0]);
            event.target.value = "";
          }}
          disabled={uploading}
        />
      </div>
    </FieldShell>
  );
}

function normalizeDropdownOption(option, emptyLabel) {
  if (option && typeof option === "object" && !Array.isArray(option)) {
    return { ...option, label: option.label ?? String(option.value ?? "") };
  }
  return { value: option, label: option || emptyLabel };
}

/**
 * Accessible select replacement with optional search. Opens as an anchored
 * menu on larger screens and as a bottom sheet on phones.
 */
export function Dropdown({
  value,
  options = [],
  onChange,
  placeholder = "Select an option",
  searchable = false,
  searchPlaceholder = "Search",
  disabled = false,
  required = false,
  clearable = false,
  ariaLabel = "Select option",
  emptyLabel = "All",
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const searchRef = useRef(null);
  const listboxId = useId();
  const normalizedOptions = options.map((option) => normalizeDropdownOption(option, emptyLabel));
  const selectedOption = normalizedOptions.find((option) => String(option.value) === String(value ?? ""));
  const normalizedQuery = query.trim().toLowerCase();
  const filteredOptions = normalizedOptions.filter((option) => !normalizedQuery || `${option.label} ${option.selectedLabel || ""} ${option.code || ""} ${option.description || ""}`.toLowerCase().includes(normalizedQuery));
  const showPlaceholder = !selectedOption;

  useEffect(() => {
    if (!open) return undefined;
    const timer = window.setTimeout(() => {
      if (searchable) searchRef.current?.focus({ preventScroll: true });
      else listRef.current?.focus({ preventScroll: true });
    }, 30);
    return () => window.clearTimeout(timer);
  }, [open, searchable]);

  useEffect(() => {
    if (!open) return;
    const activeOption = document.getElementById(`${listboxId}-${activeIndex}`);
    activeOption?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, listboxId, open]);

  function openMenu(direction = 0, focusSearch = false) {
    if (disabled) return;
    const selectedIndex = normalizedOptions.findIndex((option) => String(option.value) === String(value ?? ""));
    const nextIndex = selectedIndex >= 0 ? selectedIndex : 0;
    setActiveIndex(Math.max(0, Math.min(normalizedOptions.length - 1, nextIndex + direction)));
    if (focusSearch && searchable) {
      // Focus synchronously inside the click so mobile browsers open the keyboard.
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
    triggerRef.current?.focus({ preventScroll: true });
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
      if (!open) openMenu(event.key === "ArrowUp" ? -1 : 0);
    }
  }

  function handleMenuKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(event.key === "ArrowDown" ? 1 : -1);
    } else if ((event.key === "Enter" || (event.key === " " && event.target === listRef.current)) && filteredOptions[activeIndex]) {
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
        className="input flex items-center justify-between gap-2 text-left disabled:cursor-not-allowed"
        data-open={open}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        disabled={disabled}
        onClick={() => (open ? closeMenu() : openMenu(0, searchable))}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className={`min-w-0 flex-1 truncate ${showPlaceholder ? "text-faint" : "text-ink"}`}>
          {showPlaceholder ? placeholder : selectedOption.selectedLabel || selectedOption.label}
        </span>
        <ChevronDown className={`size-4 shrink-0 text-muted transition-transform duration-150 ${open ? "rotate-180 text-brand-600" : ""}`} aria-hidden="true" />
      </button>
      {required && <input className="native-required" tabIndex={-1} value={selectedOption && selectedOption.value !== "" ? "selected" : ""} onChange={() => {}} required aria-hidden="true" />}

      <Popover open={open} anchorRef={triggerRef} onClose={closeMenu} title={ariaLabel} layoutKey={filteredOptions.length} onKeyDown={handleMenuKeyDown}>
        {searchable && (
          <label className="relative mb-1.5 block shrink-0">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" aria-hidden="true" />
            <input
              ref={searchRef}
              className="input pr-10 pl-9"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              aria-controls={listboxId}
              aria-activedescendant={filteredOptions[activeIndex] ? `${listboxId}-${activeIndex}` : undefined}
            />
            {query && (
              <button type="button" className="btn btn-ghost btn-icon btn-sm absolute top-1/2 right-1 -translate-y-1/2" onMouseDown={(event) => event.preventDefault()} onClick={() => { setQuery(""); setActiveIndex(0); searchRef.current?.focus(); }} aria-label="Clear search">
                <X />
              </button>
            )}
          </label>
        )}
        <div
          ref={listRef}
          id={listboxId}
          className="grid min-h-0 flex-1 content-start gap-0.5 overflow-y-auto overscroll-contain outline-none"
          role="listbox"
          aria-label={ariaLabel}
          aria-activedescendant={!searchable && filteredOptions[activeIndex] ? `${listboxId}-${activeIndex}` : undefined}
          tabIndex={-1}
        >
          {filteredOptions.length ? filteredOptions.map((option, index) => {
            const Icon = option.icon;
            const selected = String(option.value) === String(value ?? "");
            const active = index === activeIndex;
            return (
              <button
                type="button"
                id={`${listboxId}-${index}`}
                key={`${String(option.value)}-${index}`}
                className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-10 ${selected ? "bg-brand-50 font-semibold text-brand-900" : active ? "bg-subtle text-ink" : "text-ink-soft hover:bg-subtle"}`}
                role="option"
                aria-selected={selected}
                disabled={option.disabled}
                tabIndex={-1}
                onPointerMove={() => setActiveIndex(index)}
                onClick={() => selectOption(option)}
              >
                {Icon && <Icon className={`size-[18px] shrink-0 ${selected ? "text-brand-600" : "text-faint"}`} aria-hidden="true" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{option.label}</span>
                  {(option.code || option.description) && <span className="mt-0.5 block truncate text-xs font-normal text-muted">{[option.code, option.description].filter(Boolean).join(" · ")}</span>}
                </span>
                {selected && <Check className="size-4 shrink-0 text-brand-600" aria-hidden="true" />}
              </button>
            );
          }) : <p className="m-0 px-3 py-8 text-center text-sm text-muted">No matches for “{query}”</p>}
        </div>
        {clearable && selectedOption && String(selectedOption.value) !== "" && (
          <button type="button" className="btn btn-ghost btn-sm mt-1.5 w-full shrink-0" onClick={() => { onChange(""); closeMenu(); }}>Clear selection</button>
        )}
      </Popover>
    </div>
  );
}
