import Image from "next/image";
import { ShieldCheck } from "lucide-react";

/**
 * Shared frame for signed-out screens (login, account access).
 * Phones: single column. Desktop (lg): form on the left, brand panel on the right.
 */
export function AuthFrame({ badge = "Secure access", aside, children }) {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-canvas px-4 py-6 sm:px-6 lg:py-10">
      <div className="pointer-events-none absolute -top-32 -left-32 size-96 rounded-full bg-brand-100 opacity-70 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-40 -bottom-40 size-[30rem] rounded-full bg-sky-100 opacity-60 blur-3xl" aria-hidden="true" />

      <section className="relative z-10 grid w-full max-w-5xl overflow-hidden rounded-[1.75rem] border border-white bg-surface shadow-overlay lg:min-h-[640px] lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.85fr)]">
        <div className="flex min-w-0 flex-col">
          <header className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-8 sm:pt-7 lg:px-12">
            <div className="flex min-w-0 items-center gap-3">
              <Image className="size-11 shrink-0 rounded-xl border border-line object-cover" src="/Logo.jpeg" alt="PNWC logo" width={44} height={44} preload />
              <div className="min-w-0">
                <strong className="block text-base leading-tight tracking-[0.08em] text-brand-900">PNWC</strong>
                <span className="block truncate text-xs text-muted">Equipment lending workspace</span>
              </div>
            </div>
            <span className="badge shrink-0 bg-brand-50 text-brand-700 ring-1 ring-brand-200 ring-inset before:hidden">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              <span className="hidden min-[400px]:inline">{badge}</span>
            </span>
          </header>

          <div className="flex flex-1 items-center px-5 py-10 sm:px-8 sm:py-12 lg:px-12">
            <div className="mx-auto w-full max-w-[420px]">{children}</div>
          </div>

          <footer className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-line px-5 py-4 text-xs text-faint sm:px-8 lg:px-12">
            <span>PNWC equipment lending</span>
            <span>Authorised team members only</span>
          </footer>
        </div>

        <aside className="relative hidden overflow-hidden bg-brand-900 p-10 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full border-[48px] border-white/5" aria-hidden="true" />
          <div className="pointer-events-none absolute right-12 bottom-28 size-28 rotate-12 rounded-[28px] border border-white/10 bg-white/[0.03]" aria-hidden="true" />
          {aside}
        </aside>
      </section>
    </main>
  );
}
