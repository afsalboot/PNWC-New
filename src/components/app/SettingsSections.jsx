"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api } from "./constants";
import { FormAlert } from "./forms";
import { ConfirmationDialog } from "./overlays";
import { SectionHeader } from "./display";
import { disableFingerprint, getFingerprintStatus, isSavedFor } from "./fingerprint";

/** A titled group of settings on the Settings page. */
export function SettingsCard({ id, icon, title, subtitle, action, tone = "default", children }) {
  const danger = tone === "danger";
  return (
    <section id={id} className={`grid w-full scroll-mt-24 gap-4 p-4 sm:p-6 ${danger ? "rounded-card border border-rose-200 bg-rose-50/50" : "card"}`}>
      {danger ? <DangerHeader icon={icon} title={title} subtitle={subtitle} /> : <SectionHeader icon={icon} title={title} subtitle={subtitle} action={action} />}
      {children}
    </section>
  );
}

function DangerHeader({ icon: Icon, title, subtitle }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-100 text-rose-700"><Icon className="size-4.5" aria-hidden="true" /></span>
      <div className="min-w-0">
        <h2 className="m-0 truncate font-display text-base font-semibold tracking-tight text-rose-950 sm:text-[1.0625rem]">{title}</h2>
        {subtitle && <p className="mt-0.5 mb-0 text-sm text-rose-900/75">{subtitle}</p>}
      </div>
    </div>
  );
}

/** One setting: icon, title, description and its control on the right. */
export function SettingRow({ icon: Icon, title, description, control, error, tone = "default" }) {
  const danger = tone === "danger";
  return (
    <div className={`grid gap-3 border-t pt-4 ${danger ? "border-rose-200" : "border-line"}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${danger ? "bg-rose-100 text-rose-700" : "bg-subtle text-muted"}`}>
            <Icon className="size-4.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className={`m-0 text-sm font-semibold ${danger ? "text-rose-950" : "text-ink"}`}>{title}</h3>
            <p className={`mt-0.5 mb-0 text-sm ${danger ? "text-rose-900/75" : "text-muted"}`}>{description}</p>
          </div>
        </div>
        {control && <div className="shrink-0 pl-12 sm:pl-0">{control}</div>}
      </div>
      {error && <FormAlert>{error}</FormAlert>}
    </div>
  );
}

/** On/off switch. */
export function Switch({ checked, onChange, disabled = false, busy = false, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-busy={busy || undefined}
      disabled={disabled || busy}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors disabled:opacity-60 ${checked ? "bg-brand-900" : "bg-line-strong"}`}
    >
      <span className={`grid size-6 place-items-center rounded-full bg-white shadow-card transition-transform ${checked ? "translate-x-6" : "translate-x-0"}`}>
        {busy && <span className="size-3.5 animate-spin rounded-full border-2 border-brand-700 border-r-transparent" aria-hidden="true" />}
      </span>
    </button>
  );
}

/** Danger zone: delete your own account, then sign out. */
export function DeleteAccountSetting({ user }) {
  const { logout } = useAuth();
  const [confirming, setConfirming] = useState(false);

  async function deleteOwnAccount() {
    await api("/api/profile", { method: "DELETE" });
    // The server removed this account's device keys; forget the local copy too.
    const fingerprint = await getFingerprintStatus();
    if (isSavedFor(fingerprint, user)) await disableFingerprint().catch(() => {});
    setConfirming(false);
    await logout();
  }

  return (
    <>
      <SettingRow
        tone="danger"
        icon={Trash2}
        title="Delete account"
        description="Your login is removed permanently. Transaction history is kept."
        control={<button type="button" className="btn btn-danger-outline btn-sm" onClick={() => setConfirming(true)}><Trash2 /><span>Delete account</span></button>}
      />
      {confirming && (
        <ConfirmationDialog
          title="Delete your account?"
          message="This permanently removes your PNWC login. Transaction records connected to your name will remain in history."
          details={`@${user?.username}`}
          confirmLabel="Delete my account"
          onCancel={() => setConfirming(false)}
          onConfirm={deleteOwnAccount}
        />
      )}
    </>
  );
}
