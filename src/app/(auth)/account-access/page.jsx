import Link from "next/link";
import { AuthFrame } from "@/components/app/AuthFrame";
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
    <AuthFrame
      badge="Controlled access"
      aside={(
        <>
          <div className="relative">
            <span className="grid size-12 place-items-center rounded-2xl border border-white/15 bg-white/10 text-brand-100"><BadgeCheck className="size-6" aria-hidden="true" /></span>
            <h2 className="mt-7 mb-3 max-w-sm font-display text-[2rem] leading-tight font-bold tracking-tight">Every account has a clear owner.</h2>
            <p className="m-0 max-w-sm text-sm leading-6 text-white/65">Only a signed-in super admin can create volunteer and manager accounts inside the protected workspace.</p>
          </div>
          <div className="relative rounded-2xl border border-white/10 bg-white/[0.06] p-4">
            <span className="mb-2 inline-flex items-center gap-2 text-xs font-semibold tracking-[0.07em] text-brand-100 uppercase"><ShieldCheck className="size-4" aria-hidden="true" />Why this matters</span>
            <p className="m-0 text-sm leading-6 text-white/65">Role-based access keeps equipment changes, lending activity and returns accountable.</p>
          </div>
        </>
      )}
    >
      <div className="mb-7">
        <p className="eyebrow m-0">Account access</p>
        <h1 className="mt-2 mb-0 font-display text-[2rem] leading-[1.1] font-bold tracking-tight text-ink sm:text-[2.5rem]">Your super admin creates your account</h1>
        <p className="mt-3 mb-0 text-[0.9375rem] leading-6 text-muted">Public sign-up is turned off so every handover is linked to an authorised team member.</p>
      </div>

      <ol className="m-0 grid list-none gap-2.5 p-0">
        {accessSteps.map(({ icon: Icon, title, detail }, index) => (
          <li className="flex items-start gap-3 rounded-2xl border border-line bg-subtle p-3.5" key={title}>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-800"><Icon className="size-5" aria-hidden="true" /></span>
            <div className="min-w-0">
              <span className="block text-xs font-medium text-muted">Step {index + 1}</span>
              <b className="block text-sm font-semibold text-ink">{title}</b>
              <p className="mt-0.5 mb-0 text-sm leading-5 text-muted">{detail}</p>
            </div>
          </li>
        ))}
      </ol>

      <Link className="btn btn-primary mt-6 min-h-12 w-full sm:w-auto" href="/login"><ArrowLeft /><span>Back to sign in</span></Link>
    </AuthFrame>
  );
}
