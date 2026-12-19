import Image from "next/image";

/**
 * Shared frame for signed-out screens (login, account access): the logo and
 * name centred on top, a title, the content in a card, and an optional
 * footer line under the card. Phones drop the card chrome and use the full
 * width; from `sm` the content sits in a centred card.
 */
export function AuthFrame({ title, description, footer, wide = false, children }) {
  return (
    <main className="flex min-h-dvh flex-col items-center bg-surface px-5 pt-[max(3rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:justify-center sm:bg-canvas sm:py-12">
      <div className={`w-full ${wide ? "max-w-md" : "max-w-sm"}`}>
        <header className="mb-8 text-center">
          <LogoLockup />
          <h1 className="mt-7 mb-0 font-display text-2xl font-bold tracking-tight text-ink">{title}</h1>
          {description && <p className="mx-auto mt-2 mb-0 max-w-xs text-sm leading-6 text-muted">{description}</p>}
        </header>

        <div className="sm:rounded-card sm:border sm:border-line sm:bg-surface sm:p-8 sm:shadow-card">{children}</div>

        {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
      </div>

      <p className="mt-auto mb-0 pt-10 text-center text-xs text-faint sm:mt-10 sm:pt-0">PNWC equipment lending · Authorised team members only</p>
    </main>
  );
}

/** Logo mark (hands and heart) over the PNWC wordmark, from the splash images. */
function LogoLockup() {
  return (
    <div className="mx-auto flex w-24 flex-col items-center">
      <div className="relative w-16">
        <Image className="h-auto w-full" src="/splash/logo-hands.webp" width={480} height={516} alt="" unoptimized preload />
        <Image className="absolute inset-0 h-auto w-full" src="/splash/logo-heart.webp" width={480} height={516} alt="" unoptimized preload />
      </div>
      <Image className="mt-2 h-auto w-full" src="/splash/logo-name.webp" width={480} height={118} alt="PNWC" unoptimized preload />
    </div>
  );
}
