"use client";

import Link from "next/link";
import { ArrowLeft, ShieldHalf, UserRoundCheck, UsersRound } from "lucide-react";

export default function SignupPage() {
  return (
    <main className="authPage !grid !min-h-dvh !place-items-center !overflow-auto !bg-[radial-gradient(circle_at_12%_12%,rgba(93,169,139,0.28),transparent_24rem),#e9eee8] !p-0 sm:!p-4 lg:!p-7">
      <div className="authShell !grid !min-h-dvh !w-full !grid-cols-1 !overflow-hidden !border-[#143e341f] !bg-white !shadow-[0_32px_90px_rgba(25,54,46,0.18)] sm:!min-h-[calc(100dvh-32px)] sm:!rounded-[28px] sm:!border lg:!min-h-[min(720px,calc(100dvh-56px))] lg:!max-w-[1080px] lg:!grid-cols-[minmax(320px,0.9fr)_minmax(430px,1.1fr)]">
        <aside className="authAside signupAside !flex !min-h-[86px] !flex-col !justify-between !bg-[radial-gradient(circle_at_18%_88%,rgba(180,230,204,0.22),transparent_18rem),#143e34] !p-5 !text-white sm:!min-h-[240px] sm:!p-7 lg:!min-h-full lg:!p-[38px]">
          <div className="authBrand"><img src="/Logo.jpeg" alt="PNWC" /><div><strong>PNWC</strong><span>Hospital equipment lending</span></div></div>
          <div className="authAsideCopy !hidden sm:!block"><span>CONTROLLED ACCESS</span><h2>Every account has a clear owner.</h2><p>Volunteer access is created and managed inside the protected PNWC workspace.</p></div>
          <div className="authFeatureList !hidden lg:!grid"><span><b>01</b> Verified team access</span><span><b>02</b> Role-based permissions</span><span><b>03</b> Accountable handovers</span></div>
        </aside>
        <section className="authPanel authFormPanel !flex !min-h-[calc(100dvh-86px)] !min-w-0 !flex-col !justify-start !gap-6 !rounded-none !border-0 !bg-white !px-5 !py-10 !shadow-none sm:!min-h-0 sm:!px-12 lg:!justify-center lg:!p-[clamp(36px,6vw,72px)]">
          <span className="grid h-[58px] w-[58px] place-items-center rounded-[18px] bg-[#d9eee4] text-[1.35rem] text-[#143e34]"><UserRoundCheck /></span>
          <div className="authHeader"><div><span className="authKicker">Account access</span><h1>Ask your super admin</h1><p>Public sign-up is disabled. Only a signed-in super admin can create a volunteer account.</p></div></div>
          <div className="grid gap-2.5">
            <div className="grid grid-cols-[auto_1fr] gap-3 rounded-[14px] border border-[#dce4de] bg-[#fafbf9] p-3.5"><UsersRound className="mt-1 text-[#217a67]" /><span className="grid gap-1"><b>Super admin creates the account</b><small className="leading-relaxed text-[#66746f]">Your name, username, and temporary password are added securely.</small></span></div>
            <div className="grid grid-cols-[auto_1fr] gap-3 rounded-[14px] border border-[#dce4de] bg-[#fafbf9] p-3.5"><ShieldHalf className="mt-1 text-[#217a67]" /><span className="grid gap-1"><b>You sign in with assigned access</b><small className="leading-relaxed text-[#66746f]">Your role controls which PNWC tools are available.</small></span></div>
          </div>
          <Link className="primaryButton !inline-flex !w-full !items-center !justify-center !gap-2.5 !no-underline sm:!w-fit" href="/login"><ArrowLeft /><span>Back to sign in</span></Link>
        </section>
      </div>
    </main>
  );
}
