"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { App } from "@capacitor/app";
import { Keyboard } from "@capacitor/keyboard";
import { Network } from "@capacitor/network";
import { StatusBar, Style } from "@capacitor/status-bar";
import { WifiOff } from "lucide-react";
import { AnimatedSplash } from "./AnimatedSplash";
import { isNativeApp } from "./native";

// Light bar with dark icons, matching the white top bar. Android 15+ draws
// edge to edge and ignores the colour, so the icons must suit a light page.
const statusBarColor = "#ffffff";
const rootPaths = ["/dashboard", "/login", "/account-access"];

/**
 * Native glue for the Capacitor shell, mounted once in the root layout:
 * animated launch splash, status bar colour, Android back button, keyboard state
 * (`data-keyboard` on <html>) and an offline banner (shown in browsers too).
 */
export function NativeShell() {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    let cancelled = false;
    const handles = [];

    function keep(promise) {
      promise
        .then((handle) => (cancelled ? handle.remove() : handles.push(handle)))
        .catch(() => {});
    }

    keep(Network.addListener("networkStatusChange", (status) => setOffline(!status.connected)));
    Network.getStatus()
      .then((status) => !cancelled && setOffline(!status.connected))
      .catch(() => {});

    if (isNativeApp()) {
      StatusBar.setStyle({ style: Style.Light }).catch(() => {});
      StatusBar.setBackgroundColor({ color: statusBarColor }).catch(() => {});

      keep(
        App.addListener("backButton", ({ canGoBack }) => {
          // An open modal, sheet or menu closes first, like pressing Escape.
          if (document.querySelector('[aria-modal="true"], [data-overlay]')) {
            document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
            return;
          }
          if (canGoBack) {
            window.history.back();
          } else if (!rootPaths.includes(pathnameRef.current)) {
            router.replace("/dashboard");
          } else {
            App.exitApp();
          }
        }),
      );

      const root = document.documentElement;
      keep(Keyboard.addListener("keyboardWillShow", () => root.setAttribute("data-keyboard", "open")));
      keep(Keyboard.addListener("keyboardWillHide", () => root.removeAttribute("data-keyboard")));
    }

    return () => {
      cancelled = true;
      handles.forEach((handle) => handle.remove());
    };
  }, [router]);

  return (
    <>
      <AnimatedSplash />
      {offline && <OfflineBanner />}
    </>
  );
}

function OfflineBanner() {
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-[1300] bg-amber-500 pt-[env(safe-area-inset-top)] text-amber-950 shadow-raised">
      <p className="mx-auto flex max-w-3xl items-center justify-center gap-2 px-4 py-2 text-sm font-medium">
        <WifiOff className="size-4 shrink-0" aria-hidden="true" />
        <span>You&apos;re offline. Changes won&apos;t save until you reconnect.</span>
      </p>
    </div>
  );
}
