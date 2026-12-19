"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Boxes, CheckCircle2, Clock3, Eye, EyeOff, HeartHandshake, LockKeyhole, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AuthFrame } from "@/components/app/AuthFrame";
import { AsyncForm, FieldShell, FormAlert, LoadingButton } from "@/components/app/ui";

const accessHighlights = [
  { icon: Boxes, label: "Inventory visibility", detail: "Know what is ready to lend" },
  { icon: HeartHandshake, label: "Reliable handovers", detail: "Keep every borrower record clear" },
  { icon: CheckCircle2, label: "Complete returns", detail: "Close the loop with confidence" },
];

export default function LoginPage() {
  const { login } = useAuth();
  const [form, setForm] = useState({ username: "", password: "" });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [retryUntil, setRetryUntil] = useState(0);
  const [retrySeconds, setRetrySeconds] = useState(0);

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
      await login({ ...form, username: form.username.trim().toLowerCase() });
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
      aside={(
        <>
          <div className="relative">
            <span className="grid size-12 place-items-center rounded-2xl border border-white/15 bg-white/10 text-brand-100"><ShieldCheck className="size-6" aria-hidden="true" /></span>
            <h2 className="mt-7 mb-3 max-w-sm font-display text-[2rem] leading-tight font-bold tracking-tight">Careful lending starts with clear records.</h2>
            <p className="m-0 max-w-sm text-sm leading-6 text-white/65">A focused workspace for equipment availability, borrower care and reliable returns.</p>
          </div>
          <ul className="relative m-0 grid list-none gap-2.5 p-0">
            {accessHighlights.map(({ icon: Icon, label, detail }) => (
              <li className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3" key={label}>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-900"><Icon className="size-[18px]" aria-hidden="true" /></span>
                <span className="min-w-0"><b className="block text-sm font-semibold">{label}</b><small className="block text-xs text-white/60">{detail}</small></span>
              </li>
            ))}
          </ul>
        </>
      )}
    >
      <div className="mb-8">
        <p className="eyebrow m-0">Team sign in</p>
        <h1 className="mt-2 mb-0 font-display text-[2rem] leading-[1.1] font-bold tracking-tight text-ink sm:text-[2.5rem]">Welcome back</h1>
        <p className="mt-3 mb-0 text-[0.9375rem] leading-6 text-muted">Sign in with the account your PNWC super admin created for you.</p>
      </div>

      <AsyncForm className="grid gap-4" onSubmit={submitLogin} noValidate>
        <FieldShell label="Username" htmlFor="login-username" error={usernameError} messageId="login-username-error">
          <div className="relative">
            <UserRound className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-faint" aria-hidden="true" />
            <input id="login-username" className="input min-h-12 pl-11" value={form.username} onChange={(event) => updateField("username", event.target.value)} onBlur={() => validateField("username")} placeholder="Enter your username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-invalid={Boolean(usernameError)} aria-describedby={usernameError ? "login-username-error" : undefined} required />
          </div>
        </FieldShell>

        <FieldShell label="Password" htmlFor="login-password" error={errors.credentials ? undefined : passwordError} messageId="login-password-error">
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-faint" aria-hidden="true" />
            <input id="login-password" className="input min-h-12 pr-12 pl-11" type={showPassword ? "text" : "password"} value={form.password} onChange={(event) => updateField("password", event.target.value)} onBlur={() => validateField("password")} placeholder="Enter your password" autoComplete="current-password" aria-invalid={Boolean(passwordError)} aria-describedby={errors.password ? "login-password-error" : undefined} required />
            <button type="button" className="btn btn-ghost btn-icon btn-sm absolute top-1/2 right-1.5 size-9 min-h-9 -translate-y-1/2" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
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

        <LoadingButton className="mt-2 min-h-12 w-full text-base" disabled={retrySeconds > 0}>
          <span>{retrySeconds > 0 ? `Try again in ${formatRetryTime(retrySeconds)}` : "Sign in"}</span>
          <ArrowRight />
        </LoadingButton>

        <p className="m-0 mt-1 text-center text-sm text-muted">Need an account? <Link className="font-semibold text-brand-700 underline decoration-brand-300 underline-offset-4 hover:text-brand-900" href="/account-access">How access works</Link></p>
      </AsyncForm>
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
