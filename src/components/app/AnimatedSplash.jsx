"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { SplashScreen } from "@capacitor/splash-screen";
import { isNativeApp } from "./native";

const seenKey = "pnwc-splash-seen";
const images = [
  { key: "hands", src: "/splash/logo-hands.png", width: 480, height: 516 },
  { key: "heart", src: "/splash/logo-heart.png", width: 480, height: 516 },
  { key: "name", src: "/splash/logo-name.png", width: 480, height: 118 },
  { key: "tagline", src: "/splash/logo-tagline.png", width: 432, height: 32 },
];

// Timeline (ms from when the images are ready). The name and tagline come
// last, then the finished logo holds for a moment before the splash fades.
const leaveAt = 3200;
const removeAt = 3620;
const loadTimeout = 1500;

/**
 * Animated launch splash for the Android app: the hands rise, the heart pops
 * in and beats, then the PNWC name and tagline reveal. Shown once per app
 * launch. In a browser it only appears with `?splash=1` (for previewing).
 */
export function AnimatedSplash() {
  const [state, setState] = useState("off"); // off | loading | playing | leaving
  const loadedRef = useRef(0);

  useEffect(() => {
    const forced = new URLSearchParams(window.location.search).has("splash");
    const native = isNativeApp();
    const seen = sessionStorage.getItem(seenKey);

    if (!forced && (!native || seen)) {
      revealPage();
      if (native) SplashScreen.hide().catch(() => {});
      return;
    }

    // Marked inside the frame callback so React's dev double-run of effects
    // (which cancels the first frame) doesn't mark it seen without playing.
    const frame = requestAnimationFrame(() => {
      sessionStorage.setItem(seenKey, "1");
      setState("loading");
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (state === "off") return;

    if (state === "loading") {
      // The overlay is painted (plain white), so the page behind it and the
      // native splash can both go.
      revealPage();
      SplashScreen.hide({ fadeOutDuration: 150 }).catch(() => {});
      const fallback = setTimeout(() => setState("playing"), loadTimeout);
      return () => clearTimeout(fallback);
    }

    if (state === "playing") {
      const leave = setTimeout(() => setState("leaving"), leaveAt);
      const remove = setTimeout(() => setState("off"), removeAt);
      return () => {
        clearTimeout(leave);
        clearTimeout(remove);
      };
    }
  }, [state]);

  function handleLoad() {
    loadedRef.current += 1;
    if (loadedRef.current === images.length) setState((current) => (current === "loading" ? "playing" : current));
  }

  if (state === "off") return null;

  const [hands, heart, name, tagline] = images;
  return (
    <div className="splash" data-state={state} role="status" aria-label="Loading PNWC">
      <div className="splash-glow" aria-hidden="true" />
      <div className="relative flex flex-col items-center">
        <div className="relative w-40 sm:w-48">
          <Image className="splash-hands h-auto w-full" src={hands.src} width={hands.width} height={hands.height} alt="" unoptimized preload onLoad={handleLoad} />
          <Image className="splash-heart absolute inset-0 h-auto w-full" src={heart.src} width={heart.width} height={heart.height} alt="" unoptimized preload onLoad={handleLoad} />
        </div>
        <Image className="splash-name mt-3 h-auto w-40 sm:w-48" src={name.src} width={name.width} height={name.height} alt="PNWC" unoptimized preload onLoad={handleLoad} />
        <Image className="splash-tagline mt-2 h-auto w-48 sm:w-56" src={tagline.src} width={tagline.width} height={tagline.height} alt="A little help can make a big change." unoptimized preload onLoad={handleLoad} />
      </div>
    </div>
  );
}

/** Undoes the layout's splashGuard, which hides the page until the splash shows. */
function revealPage() {
  document.documentElement.classList.remove("splash-pending");
}
