"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AsyncForm, LoadingButton } from "@/components/app/ui";

export default function LoginPage() {
  const { login } = useAuth();
  const [form, setForm] = useState({ username: "", password: "" });
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function submitLogin(event) {
    event.preventDefault();
    setMessage("");
    if (form.username.trim().length < 3 || form.password.length < 1) {
      setMessage("Enter your username and password to continue.");
      return;
    }
    try {
      await login(form);
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <main className="authPage !grid !min-h-dvh !place-items-center !overflow-auto !bg-[radial-gradient(circle_at_12%_12%,rgba(93,169,139,0.28),transparent_24rem),#e9eee8] !p-0 sm:!p-4 lg:!p-7">
      <div className="authShell !grid !min-h-dvh !w-full !grid-cols-1 !overflow-hidden !border-[#143e341f] !bg-white !shadow-[0_32px_90px_rgba(25,54,46,0.18)] sm:!min-h-[calc(100dvh-32px)] sm:!rounded-[28px] sm:!border lg:!min-h-[min(720px,calc(100dvh-56px))] lg:!max-w-[1080px] lg:!grid-cols-[minmax(320px,0.9fr)_minmax(430px,1.1fr)]">
        <aside className="authAside !flex !min-h-[86px] !flex-col !justify-between !bg-[radial-gradient(circle_at_18%_88%,rgba(180,230,204,0.22),transparent_18rem),#143e34] !p-5 !text-white sm:!min-h-[240px] sm:!p-7 lg:!min-h-full lg:!p-[38px]">
          <div className="authBrand"><img src="/Logo.jpeg" alt="PNWC" /><div><strong>PNWC</strong><span>Hospital equipment lending</span></div></div>
          <div className="authAsideCopy !hidden sm:!block"><span>PNWC OPERATIONS</span><h2>Care moves better when equipment does.</h2><p>A focused workspace for hospital equipment lending, borrower care, and reliable returns.</p></div>
          <div className="authFeatureList !hidden lg:!grid"><span><b>01</b> Clear equipment availability</span><span><b>02</b> Accountable handovers</span><span><b>03</b> Complete return history</span></div>
        </aside>
        <section className="authPanel authFormPanel !flex !min-h-[calc(100dvh-86px)] !min-w-0 !flex-col !justify-start !rounded-none !border-0 !bg-white !px-5 !py-10 !shadow-none sm:!min-h-0 sm:!px-12 lg:!justify-center lg:!p-[clamp(36px,6vw,72px)]">
        <div className="authHeader">
          <div>
            <span className="authKicker">Secure workspace</span>
            <h1 className="!text-[clamp(2.45rem,5vw,3.8rem)] !font-[720] !tracking-[-0.055em] !text-[#1a2825]">Welcome back</h1>
            <p>Use the account assigned by your PNWC super admin.</p>
          </div>
        </div>
        <AsyncForm className="authForm loginForm" onSubmit={submitLogin}>
          <label className="field">
            <span>Username</span>
            <input value={form.username} onChange={(event) => setForm((current) => ({ ...current, username: event.target.value }))} placeholder="Username" required />
          </label>
          <label className="field">
            <span>Password</span>
            <div className="passwordField"><input type={showPassword ? "text" : "password"} value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} placeholder="Password" required /><button type="button" className="passwordToggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} title={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff /> : <Eye />}</button></div>
          </label>
          {message && <p className="emptyText">{message}</p>}
          <LoadingButton className="primaryButton">Login</LoadingButton>
          <Link className="authLink" href="/signup">How do I get an account?</Link>
        </AsyncForm>
        </section>
      </div>
    </main>
  );
}
