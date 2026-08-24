"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Boxes, CheckCircle2, Clock3, Eye, EyeOff, HeartHandshake, LockKeyhole, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AsyncForm, FormAlert, LoadingButton } from "@/components/app/ui";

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

  return (
    <main className="relative grid min-h-dvh overflow-hidden bg-[#edf2ee] px-3 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
      <div className="pointer-events-none absolute -top-28 -left-28 h-80 w-80 rounded-full bg-[#cde5d8] opacity-70 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 -bottom-36 h-[28rem] w-[28rem] rounded-full bg-[#dce7f0] opacity-80 blur-3xl" />

      <section className="relative z-10 mx-auto grid min-h-[calc(100dvh-2rem)] w-full max-w-[1120px] overflow-hidden rounded-[26px] border border-white/80 bg-white shadow-[0_30px_90px_rgba(22,49,41,0.14)] sm:min-h-[calc(100dvh-3rem)] sm:rounded-[32px] lg:min-h-[min(720px,calc(100dvh-4rem))] lg:grid-rows-[auto_1fr_auto]">
        <header className="flex min-w-0 items-center justify-between gap-3 border-b border-[#e3e9e4] px-4 py-4 sm:px-7 sm:py-5 lg:px-9">
          <div className="flex min-w-0 items-center gap-3">
            <Image className="h-11 w-11 shrink-0 rounded-[14px] border border-[#d8e3dc] object-cover shadow-sm sm:h-12 sm:w-12" src="/Logo.jpeg" alt="PNWC logo" width={48} height={48} priority />
            <div className="min-w-0">
              <strong className="block text-base font-extrabold tracking-[0.08em] text-[#143e34] sm:text-lg">PNWC</strong>
              <span className="block truncate text-xs font-semibold text-[#74817c]">Equipment lending workspace</span>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#cfe1d7] bg-[#eff7f2] px-2.5 py-2 text-[0.65rem] font-extrabold tracking-[0.06em] text-[#176453] uppercase sm:px-3 sm:text-xs">
            <ShieldCheck className="h-4 w-4" />
            <span className="hidden min-[390px]:inline">Secure access</span>
          </span>
        </header>

        <div className="grid min-w-0 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.82fr)]">
          <section className="flex min-w-0 items-center px-5 py-9 sm:px-10 sm:py-12 lg:px-[clamp(3rem,6vw,5.5rem)] lg:py-14">
            <div className="mx-auto w-full max-w-[440px]">
              <div className="mb-7 sm:mb-8">
                <span className="mb-3 inline-flex items-center gap-2 text-[0.68rem] font-extrabold tracking-[0.12em] text-[#217a67] uppercase"><span className="h-px w-7 bg-[#75aa95]" />Team sign in</span>
                <h1 className="m-0 text-[2.35rem] leading-[1.02] font-[780] tracking-[-0.055em] text-[#172622] sm:text-[3.25rem]">Welcome to your workspace.</h1>
                <p className="mt-4 mb-0 max-w-md text-sm leading-6 text-[#66746f] sm:text-[0.95rem]">Sign in with the account assigned by your PNWC super admin.</p>
              </div>

              <AsyncForm className="grid gap-4" onSubmit={submitLogin} noValidate>
                <label className="grid gap-2">
                  <span className="text-[0.7rem] font-extrabold tracking-[0.06em] text-[#52615c] uppercase">Username</span>
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-[#7a8983]" />
                    <input id="login-username" className={`min-h-[52px] w-full rounded-[14px] border bg-[#f8faf8] !pr-4 !pl-12 text-base font-semibold text-[#1a2825] outline-none transition focus:bg-white focus:ring-4 ${errors.username || errors.credentials ? "border-[#d86155] focus:border-[#c74438] focus:ring-[#d8615520]" : "border-[#cbd7cf] focus:border-[#217a67] focus:ring-[#217a6718]"}`} value={form.username} onChange={(event) => updateField("username", event.target.value)} onBlur={() => validateField("username")} placeholder="Enter your username" autoComplete="username" autoCapitalize="none" aria-invalid={Boolean(errors.username || errors.credentials)} aria-describedby={errors.username || errors.credentials ? "login-username-error" : undefined} required />
                  </div>
                  {(errors.username || errors.credentials) && <span id="login-username-error" className="text-xs font-semibold leading-4 text-[#b5423c]" role="alert">{errors.username || errors.credentials}</span>}
                </label>

                <label className="grid gap-2">
                  <span className="text-[0.7rem] font-extrabold tracking-[0.06em] text-[#52615c] uppercase">Password</span>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-[#7a8983]" />
                    <input id="login-password" className={`min-h-[52px] w-full rounded-[14px] border bg-[#f8faf8] !pr-12 !pl-12 text-base font-semibold text-[#1a2825] outline-none transition focus:bg-white focus:ring-4 ${errors.password || errors.credentials ? "border-[#d86155] focus:border-[#c74438] focus:ring-[#d8615520]" : "border-[#cbd7cf] focus:border-[#217a67] focus:ring-[#217a6718]"}`} type={showPassword ? "text" : "password"} value={form.password} onChange={(event) => updateField("password", event.target.value)} onBlur={() => validateField("password")} placeholder="Enter your password" autoComplete="current-password" aria-invalid={Boolean(errors.password || errors.credentials)} aria-describedby={errors.password || errors.credentials ? "login-password-error" : undefined} required />
                    <button type="button" className="absolute top-1/2 right-2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-xl border-0 bg-transparent text-[#52615c] transition hover:bg-[#eaf3ee] hover:text-[#176453]" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} title={showPassword ? "Hide password" : "Show password"}>
                      {showPassword ? <EyeOff className="h-[19px] w-[19px]" /> : <Eye className="h-[19px] w-[19px]" />}
                    </button>
                  </div>
                  {(errors.password || errors.credentials) && <span id="login-password-error" className="text-xs font-semibold leading-4 text-[#b5423c]" role="alert">{errors.password || errors.credentials}</span>}
                </label>

                {message && <FormAlert>{message}</FormAlert>}

                {retrySeconds > 0 && (
                  <div className="flex items-center justify-between gap-3 rounded-[14px] border border-[#ead7ad] bg-[#fff8e8] px-3.5 py-3 text-sm font-semibold text-[#805d19]" role="status">
                    <span className="flex min-w-0 items-center gap-2">
                      <Clock3 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Too many attempts. Try again when the timer ends.</span>
                    </span>
                    <time className="shrink-0 font-mono text-base font-extrabold tabular-nums" aria-label={`${retrySeconds} seconds remaining`}>
                      {formatRetryTime(retrySeconds)}
                    </time>
                  </div>
                )}

                <LoadingButton className="primaryButton !mt-1 !min-h-[52px] !w-full !rounded-[14px] !bg-[#143e34] !text-base !shadow-[0_14px_28px_rgba(20,62,52,0.18)] hover:!bg-[#1b5748]" disabled={retrySeconds > 0}>
                  <span>{retrySeconds > 0 ? `Try again in ${formatRetryTime(retrySeconds)}` : "Sign in"}</span>
                  <ArrowRight className="h-[18px] w-[18px]" />
                </LoadingButton>

                <p className="m-0 text-center text-sm text-[#74817c]">Need access? <Link className="font-extrabold text-[#176453] underline decoration-[#98bbaa] underline-offset-4 hover:text-[#143e34]" href="/account-access">Learn how accounts work</Link></p>
              </AsyncForm>
            </div>
          </section>

          <aside className="relative hidden overflow-hidden bg-[#143e34] p-8 text-white lg:flex lg:flex-col lg:justify-between xl:p-10">
            <div className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full border-[42px] border-white/5" />
            <div className="pointer-events-none absolute right-10 bottom-24 h-28 w-28 rotate-12 rounded-[28px] border border-white/10 bg-white/[0.03]" />
            <div className="relative">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-[#d7f1e2]"><ShieldCheck className="h-6 w-6" /></span>
              <h2 className="mt-7 mb-3 max-w-sm text-[2rem] leading-[1.08] font-[740] tracking-[-0.04em]">Careful lending starts with clear records.</h2>
              <p className="m-0 max-w-sm text-sm leading-6 text-white/65">A focused workspace for equipment availability, borrower care, and reliable returns.</p>
            </div>
            <div className="relative grid gap-2.5">
              {accessHighlights.map(({ icon: Icon, label, detail }) => (
                <div className="grid grid-cols-[40px_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3" key={label}>
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#d7f1e2] text-[#143e34]"><Icon className="h-[18px] w-[18px]" /></span>
                  <span className="min-w-0"><b className="block text-sm">{label}</b><small className="mt-0.5 block text-xs text-white/55">{detail}</small></span>
                </div>
              ))}
            </div>
          </aside>
        </div>

        <footer className="flex flex-col gap-1 border-t border-[#e3e9e4] px-5 py-3.5 text-[0.7rem] font-semibold text-[#7a8983] sm:flex-row sm:items-center sm:justify-between sm:px-7 lg:px-9">
          <span>PNWC equipment lending</span>
          <span>Authorized team members only</span>
        </footer>
      </section>
    </main>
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
