import Link from "next/link";
import { AuthFrame } from "@/components/app/AuthFrame";

const accessSteps = [
  {
    title: "Ask your PNWC super admin",
    detail: "Share your name and preferred username with the person who manages your team.",
  },
  {
    title: "They create your account",
    detail: "The super admin assigns your role and gives you a temporary password.",
  },
  {
    title: "Sign in",
    detail: "Your role decides which equipment and transaction tools you can use.",
  },
];

export default function AccountAccessPage() {
  return (
    <AuthFrame
      wide
      title="How to get an account"
      description="Public sign-up is turned off, so every loan is linked to an authorised team member."
    >
      <ol className="m-0 grid list-none gap-5 p-0">
        {accessSteps.map(({ title, detail }, index) => (
          <li className="flex items-start gap-3.5" key={title}>
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700 ring-1 ring-brand-200 ring-inset" aria-hidden="true">{index + 1}</span>
            <div className="min-w-0 pt-1">
              <b className="block text-sm font-semibold text-ink">{title}</b>
              <p className="mt-1 mb-0 text-sm leading-6 text-muted">{detail}</p>
            </div>
          </li>
        ))}
      </ol>

      <Link className="btn btn-primary mt-7 min-h-12 w-full text-base" href="/login">Back to sign in</Link>
    </AuthFrame>
  );
}
