"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Clock3, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AuthFrame } from "@/components/app/AuthFrame";
import { FingerprintOffer, FingerprintSignIn } from "@/components/app/FingerprintLogin";
import { getFingerprintStatus, shouldOfferFingerprint } from "@/components/app/fingerprint";
import { AsyncForm, FieldShell, FormAlert, LoadingButton } from "@/components/app/ui";

export default function LoginPage() {
  const { login, finishSignIn } = useAuth();
  const [form, setForm] = useState({ username: "", password: "" });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [retryUntil, setRetryUntil] = useState(0);
  const [retrySeconds, setRetrySeconds] = useState(0);
  const [fingerprint, setFingerprint] = useState({ available: false, saved: false });
  const [offerFor, setOfferFor] = useState(null);

  useEffect(() => {
    let active = true;
    getFingerprintStatus().then((status) => active && setFingerprint(status));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!retryUntil) return undefined;

    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((retryUntil - Date.now()) / 1000));
      setRetrySeconds(remaining);
      if (remaining === 0) setRetryUntil(0);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [retryUntil]);

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[key];
      delete next.credentials;
      return next;
    });
    setMessage("");
  }

  function validateField(key) {
    const error = getLoginFieldError(key, form[key]);
    setErrors((current) => ({ ...current, [key]: error }));
  }

  async function submitLogin(event) {
    event.preventDefault();
    if (retrySeconds > 0) return;
    setMessage("");
    const nextErrors = validateLoginForm(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    try {
      const user = await login({ ...form, username: form.username.trim().toLowerCase() }, { redirect: false });
      const status = await getFingerprintStatus();
      if (shouldOfferFingerprint(status, user)) setOfferFor(user);
      else finishSignIn(user);
    } catch (error) {
      if (error.status === 429 && error.retryAfterSeconds) {
        setRetrySeconds(error.retryAfterSeconds);
        setRetryUntil(Date.now() + error.retryAfterSeconds * 1000);
        setMessage("");
        return;
      }
      if (/invalid login details/i.test(error.message || "")) {
        setErrors({ credentials: "The username or password does not match." });
        return;
      }
      setMessage(error.message || "Unable to sign in. Please try again.");
    }
  }

  const usernameError = errors.username || errors.credentials;
  const passwordError = errors.password || errors.credentials;

  return (
    <AuthFrame
      title="Sign in to your account"
      description="Use the username and password your PNWC super admin gave you."
      footer={(
        <>
          Need an account?{" "}
          <Link className="font-semibold text-brand-700 hover:text-brand-900 hover:underline" href="/account-access">How access works</Link>
        </>
      )}
    >
      <AsyncForm className="grid gap-5" onSubmit={submitLogin} noValidate>
        <FieldShell label="Username" htmlFor="login-username" error={usernameError} messageId="login-username-error">
          <input id="login-username" className="input" value={form.username} onChange={(event) => updateField("username", event.target.value)} onBlur={() => validateField("username")} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-invalid={Boolean(usernameError)} aria-describedby={usernameError ? "login-username-error" : undefined} required />
        </FieldShell>

        <FieldShell label="Password" htmlFor="login-password" error={errors.credentials ? undefined : passwordError} messageId="login-password-error">
          <div className="relative">
            <input id="login-password" className="input pr-12" type={showPassword ? "text" : "password"} value={form.password} onChange={(event) => updateField("password", event.target.value)} onBlur={() => validateField("password")} autoComplete="current-password" aria-invalid={Boolean(passwordError)} aria-describedby={errors.password ? "login-password-error" : undefined} required />
            <button type="button" className="btn btn-ghost btn-icon btn-sm absolute top-1/2 right-1 size-9 min-h-9 -translate-y-1/2 text-muted" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
              {showPassword ? <EyeOff /> : <Eye />}
            </button>
          </div>
        </FieldShell>

        {message && <FormAlert>{message}</FormAlert>}

        {retrySeconds > 0 && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm font-medium text-amber-900" role="status">
            <span className="flex min-w-0 items-center gap-2">
              <Clock3 className="size-4 shrink-0" aria-hidden="true" />
              <span>Too many attempts. Try again when the timer ends.</span>
            </span>
            <time className="shrink-0 font-mono text-base font-bold tabular-nums" aria-label={`${retrySeconds} seconds remaining`}>{formatRetryTime(retrySeconds)}</time>
          </div>
        )}

        <LoadingButton className="mt-1 min-h-12 w-full text-base" disabled={retrySeconds > 0 || Boolean(offerFor)}>
          {retrySeconds > 0 ? `Try again in ${formatRetryTime(retrySeconds)}` : "Sign in"}
        </LoadingButton>
      </AsyncForm>

      <FingerprintSignIn status={fingerprint} onSignedIn={finishSignIn} disabled={Boolean(offerFor)} />

      {offerFor && <FingerprintOffer user={offerFor} onDone={() => finishSignIn(offerFor)} />}
    </AuthFrame>
  );
}

function formatRetryTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function validateLoginForm(form) {
  return ["username", "password"].reduce((errors, key) => {
    const error = getLoginFieldError(key, form[key]);
    if (error) errors[key] = error;
    return errors;
  }, {});
}

function getLoginFieldError(key, value) {
  const text = String(value || "");
  if (key === "username") {
    if (!text.trim()) return "Username is required.";
    if (text.trim().length < 3) return "Username must contain at least 3 characters.";
  }
  if (key === "password" && !text) return "Password is required.";
  return "";
}
