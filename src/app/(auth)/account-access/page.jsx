import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, KeyRound, ShieldCheck, UserRoundCheck, UsersRound } from "lucide-react";

const accessSteps = [
  {
    icon: UsersRound,
    title: "Ask your PNWC super admin",
    detail: "Share your name and preferred username with the person who manages your team.",
  },
  {
    icon: UserRoundCheck,
    title: "Your account is created securely",
    detail: "The super admin assigns your role and gives you a temporary password.",
  },
  {
    icon: KeyRound,
    title: "Sign in with assigned access",
    detail: "Your role controls the equipment and transaction tools available to you.",
  },
];

export default function AccountAccessPage() {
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
            <span className="hidden min-[390px]:inline">Controlled access</span>
          </span>
        </header>

        <div className="grid min-w-0 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.82fr)]">
          <section className="flex min-w-0 items-center px-5 py-9 sm:px-10 sm:py-12 lg:px-[clamp(3rem,6vw,5.5rem)] lg:py-14">
            <div className="mx-auto w-full max-w-[470px]">
              <div className="mb-6 sm:mb-7">
                <span className="mb-3 inline-flex items-center gap-2 text-[0.68rem] font-extrabold tracking-[0.12em] text-[#217a67] uppercase"><span className="h-px w-7 bg-[#75aa95]" />Account access</span>
                <h1 className="m-0 text-[2.2rem] leading-[1.03] font-[780] tracking-[-0.05em] text-[#172622] sm:text-[3rem]">Your super admin creates your account.</h1>
                <p className="mt-4 mb-0 max-w-md text-sm leading-6 text-[#66746f] sm:text-[0.95rem]">Public registration is disabled to keep PNWC equipment records protected and each handover connected to an authorized team member.</p>
              </div>

              <div className="grid gap-2.5">
                {accessSteps.map(({ icon: Icon, title, detail }, index) => (
                  <div className="grid grid-cols-[42px_minmax(0,1fr)] items-start gap-3 rounded-2xl border border-[#dce4de] bg-[#fafbf9] p-3.5" key={title}>
                    <span className="grid h-[42px] w-[42px] place-items-center rounded-[13px] bg-[#e4f2ea] text-[#176453]"><Icon className="h-5 w-5" /></span>
                    <div className="min-w-0 pt-0.5">
                      <span className="mb-1 block text-[0.65rem] font-extrabold tracking-[0.08em] text-[#7a8983] uppercase">Step {index + 1}</span>
                      <b className="block text-sm text-[#1a2825]">{title}</b>
                      <p className="mt-1 mb-0 text-xs leading-5 text-[#66746f]">{detail}</p>
                    </div>
                  </div>
                ))}
              </div>

              <Link className="mt-5 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#143e34] px-5 text-sm font-extrabold text-white no-underline shadow-[0_14px_28px_rgba(20,62,52,0.18)] transition hover:bg-[#1b5748] sm:w-fit" href="/login"><ArrowLeft className="h-[18px] w-[18px]" /><span>Back to sign in</span></Link>
            </div>
          </section>

          <aside className="relative hidden overflow-hidden bg-[#143e34] p-8 text-white lg:flex lg:flex-col lg:justify-between xl:p-10">
            <div className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full border-[42px] border-white/5" />
            <div className="pointer-events-none absolute right-10 bottom-24 h-28 w-28 rotate-12 rounded-[28px] border border-white/10 bg-white/[0.03]" />
            <div className="relative">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-[#d7f1e2]"><BadgeCheck className="h-6 w-6" /></span>
              <h2 className="mt-7 mb-3 max-w-sm text-[2rem] leading-[1.08] font-[740] tracking-[-0.04em]">Every account has a clear owner.</h2>
              <p className="m-0 max-w-sm text-sm leading-6 text-white/65">Only a signed-in super admin can create volunteer and manager accounts inside the protected workspace.</p>
            </div>
            <div className="relative rounded-2xl border border-white/10 bg-white/[0.06] p-4">
              <span className="mb-2 inline-flex items-center gap-2 text-xs font-extrabold tracking-[0.07em] text-[#d7f1e2] uppercase"><ShieldCheck className="h-4 w-4" />Why this matters</span>
              <p className="m-0 text-sm leading-6 text-white/65">Role-based access keeps equipment changes, lending activity, and returns accountable.</p>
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
