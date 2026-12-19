"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Fingerprint } from "lucide-react";
import { FormAlert, LoadingButton } from "./forms";
import { useBodyScrollLock } from "./Popover";
import { hapticSuccess, isNativeApp } from "./native";
import { SettingRow, Switch } from "./SettingsSections";
import {
  declineFingerprint,
  disableFingerprint,
  enableFingerprint,
  getFingerprintStatus,
  isSavedFor,
  signInWithFingerprint,
} from "./fingerprint";

/**
 * Login page: the fingerprint button under "Sign in", shown once this phone
 * has fingerprint sign-in turned on. Calls onSignedIn(user) on success.
 */
export function FingerprintSignIn({ status, onSignedIn, disabled = false }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [turnedOff, setTurnedOff] = useState(false);

  if (turnedOff) return error ? <FormAlert className="mt-5">{error}</FormAlert> : null;
  if (!status.available || !status.saved) return null;

  async function signIn() {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      const user = await signInWithFingerprint();
      if (user) {
        hapticSuccess();
        onSignedIn(user);
        return;
      }
    } catch (signInError) {
      setError(signInError.message);
      if (signInError.turnedOff) setTurnedOff(true);
    }
    setBusy(false);
  }

  const firstName = status.name?.split(" ")[0];
  return (
    <div className="mt-5 grid gap-4">
      <div className="flex items-center gap-3 text-xs font-medium text-faint" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" />
      </div>
      <button
        type="button"
        className="group mx-auto grid justify-items-center gap-2 rounded-card p-2 text-sm font-semibold text-brand-800 disabled:opacity-60"
        onClick={signIn}
        disabled={busy || disabled}
      >
        <span className="grid size-16 place-items-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-brand-200 transition-colors group-hover:bg-brand-100 group-active:bg-brand-100">
          {busy
            ? <span className="size-6 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />
            : <Fingerprint className="size-8" strokeWidth={1.6} aria-hidden="true" />}
        </span>
        <span>{firstName ? `Sign in as ${firstName}` : "Sign in with fingerprint"}</span>
      </button>
      {error && <FormAlert>{error}</FormAlert>}
    </div>
  );
}

/**
 * After a password sign-in: offers to turn on fingerprint sign-in for this
 * phone. Calls onDone() when the person turns it on or says not now.
 */
export function FingerprintOffer({ user, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const titleId = useId();
  const busyRef = useRef(false);
  useBodyScrollLock(true);

  useEffect(() => {
    // Escape and the Android back button mean "Not now".
    function handleKeyDown(event) {
      if (event.key === "Escape" && !busyRef.current) skip();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  });

  function skip() {
    declineFingerprint(user);
    onDone();
  }

  async function turnOn() {
    setError("");
    setBusy(true);
    busyRef.current = true;
    try {
      if (await enableFingerprint(user)) {
        hapticSuccess();
        onDone();
        return;
      }
    } catch (enableError) {
      setError(enableError.message);
    }
    setBusy(false);
    busyRef.current = false;
  }

  return (
    <div className="fixed inset-0 z-[110] flex items-end justify-center bg-brand-950/50 backdrop-blur-[2px] animate-fade-in sm:items-center sm:p-6" role="presentation">
      <section
        className="grid w-full gap-5 rounded-t-3xl bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-overlay animate-sheet-up sm:max-w-md sm:rounded-3xl sm:p-6 sm:animate-pop-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="grid justify-items-center gap-3 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-brand-200">
            <Fingerprint className="size-8" strokeWidth={1.6} aria-hidden="true" />
          </span>
          <h2 id={titleId} className="m-0 font-display text-lg font-semibold tracking-tight text-ink">Sign in with your fingerprint?</h2>
          <p className="m-0 max-w-sm text-sm leading-6 text-muted">
            Next time, use your fingerprint on this phone instead of typing your password. You can turn it off in your profile.
          </p>
        </div>
        {error && <FormAlert>{error}</FormAlert>}
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" className="btn btn-secondary" onClick={skip} disabled={busy}>Not now</button>
          <LoadingButton type="button" onClick={turnOn} loading={busy}>
            <Fingerprint />
            <span>Turn on</span>
          </LoadingButton>
        </div>
      </section>
    </div>
  );
}

/**
 * Settings page: turn fingerprint sign-in on or off for this phone. Explains
 * why it can't be used in a browser or on a phone without a fingerprint.
 */
export function FingerprintSetting({ user }) {
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getFingerprintStatus().then((next) => active && setStatus(next));
    return () => {
      active = false;
    };
  }, []);

  const on = Boolean(status && isSavedFor(status, user));

  async function toggle(turnOn) {
    setError("");
    setBusy(true);
    try {
      if (!turnOn) await disableFingerprint();
      else if (await enableFingerprint(user)) hapticSuccess();
      setStatus(await getFingerprintStatus());
    } catch (toggleError) {
      setError(toggleError.message);
    } finally {
      setBusy(false);
    }
  }

  let description = "Sign in on this phone with your fingerprint instead of your password.";
  if (status && !status.available) {
    description = isNativeApp()
      ? "Add a fingerprint in your phone's settings to use it here."
      : "Available in the PNWC Android app.";
  } else if (on) {
    description = "On for this phone. Signing out keeps it, so you can sign back in with your fingerprint.";
  }

  return (
    <SettingRow
      icon={Fingerprint}
      title="Fingerprint sign-in"
      description={description}
      error={error}
      control={status?.available && <Switch checked={on} onChange={toggle} busy={busy} label="Fingerprint sign-in" />}
    />
  );
}
