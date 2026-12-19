"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { registerPlugin } from "@capacitor/core";
import { SplashScreen } from "@capacitor/splash-screen";
import { isNativeApp } from "./native";

const seenKey = "pnwc-splash-seen";
const images = [
  { key: "hands", src: "/splash/logo-hands.webp", width: 480, height: 516 },
  { key: "heart", src: "/splash/logo-heart.webp", width: 480, height: 516 },
  { key: "name", src: "/splash/logo-name.webp", width: 480, height: 118 },
  { key: "tagline", src: "/splash/logo-tagline.webp", width: 432, height: 32 },
];

// Timeline (ms from when the images are ready). The name and tagline come
// last, then the finished logo holds for a moment before the splash fades.
// In the app the native splash has already shown the logo mark, so the
// "handoff" version starts from it and is shorter.
const timings = {
  full: { leaveAt: 3200, removeAt: 3620 },
  handoff: { leaveAt: 2000, removeAt: 2420 },
};
const loadTimeout = 1500;
// Visible width of the mark on the native splash, in dp (= CSS px):
// android/app/src/main/res/drawable-nodpi/splash_mark.webp.
const nativeMarkWidth = 120;
// Share of the hands image's width that the mark fills.
const markFill = 453 / 480;
// Native helper (SplashInfoPlugin.java) that says where the native splash's
// mark is. Older app builds lack it: the screen centre is used.
const PnwcSplash = registerPlugin("PnwcSplash");

/**
 * Animated launch splash for the Android app. Shown once per app launch.
 *
 * In the app it takes over from the native splash, which shows the logo mark
 * (hands and heart) while the site loads: the mark starts at the native one's
 * size and place, settles into position and beats, then the PNWC name and
 * tagline reveal. In a browser it only appears with `?splash=1` (for
 * previewing), and plays the full version: the hands rise, the heart pops in.
 * `?splash=handoff` previews the app version.
 */
export function AnimatedSplash() {
  const [state, setState] = useState("off"); // off | loading | playing | leaving
  const [mode, setMode] = useState("full"); // full | handoff
  const readyRef = useRef(0); // images loaded, plus the mark's start position
  const rootRef = useRef(null);
  const markRef = useRef(null);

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
    const preview = new URLSearchParams(window.location.search).get("splash");
    const frame = requestAnimationFrame(() => {
      sessionStorage.setItem(seenKey, "1");
      setMode(native || preview === "handoff" ? "handoff" : "full");
      setState("loading");
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // Before the first paint: where the mark starts so it lines up with the
  // native splash's (nativeMarkWidth wide, centred on the screen).
  useLayoutEffect(() => {
    if (state !== "loading") return;
    if (mode !== "handoff") {
      markReady();
      return;
    }
    const box = markRef.current.getBoundingClientRect();
    const root = rootRef.current;
    const startAt = (x, y) => {
      root.style.setProperty("--mark-x", `${x - (box.left + box.width / 2)}px`);
      root.style.setProperty("--mark-y", `${y - (box.top + box.height / 2)}px`);
    };
    root.style.setProperty("--mark-scale", `${nativeMarkWidth / (box.width * markFill)}`);
    startAt(window.innerWidth / 2, window.innerHeight / 2);
    if (!isNativeApp()) {
      markReady();
      return;
    }
    PnwcSplash.markCenter()
      .then(({ x, y }) => startAt(x, y))
      .catch(() => {})
      .finally(markReady);
  }, [state, mode]);

  useEffect(() => {
    if (state === "off") return;

    if (state === "loading") {
      // The overlay is painted (plain white), so the page behind it can show.
      revealPage();
      const fallback = setTimeout(() => setState("playing"), loadTimeout);
      return () => clearTimeout(fallback);
    }

    if (state === "playing") {
      // The logo is on screen, so the native splash can go.
      SplashScreen.hide({ fadeOutDuration: 200 }).catch(() => {});
      const leave = setTimeout(() => setState("leaving"), timings[mode].leaveAt);
      return () => clearTimeout(leave);
    }

    // Its own timer: the "playing" one is cleared when the state changes.
    const { leaveAt, removeAt } = timings[mode];
    const remove = setTimeout(() => setState("off"), removeAt - leaveAt);
    return () => clearTimeout(remove);
  }, [state, mode]);

  function markReady() {
    readyRef.current += 1;
    if (readyRef.current === images.length + 1) setState((current) => (current === "loading" ? "playing" : current));
  }

  if (state === "off") return null;

  const [hands, heart, name, tagline] = images;
  return (
    <div ref={rootRef} className="splash" data-state={state} data-mode={mode} role="status" aria-label="Loading PNWC">
      <div className="splash-glow" aria-hidden="true" />
      <div className="relative flex flex-col items-center">
        <div ref={markRef} className="relative w-40 sm:w-48">
          <div className="splash-mark">
            <Image className="splash-hands h-auto w-full" src={hands.src} width={hands.width} height={hands.height} alt="" unoptimized preload onLoad={markReady} />
            <Image className="splash-heart absolute inset-0 h-auto w-full" src={heart.src} width={heart.width} height={heart.height} alt="" unoptimized preload onLoad={markReady} />
          </div>
        </div>
        <Image className="splash-name mt-3 h-auto w-40 sm:w-48" src={name.src} width={name.width} height={name.height} alt="PNWC" unoptimized preload onLoad={markReady} />
        <Image className="splash-tagline mt-2 h-auto w-48 sm:w-56" src={tagline.src} width={tagline.width} height={tagline.height} alt="A little help can make a big change." unoptimized preload onLoad={markReady} />
      </div>
    </div>
  );
}

/** Undoes the layout's splashGuard, which hides the page until the splash shows. */
function revealPage() {
  document.documentElement.classList.remove("splash-pending");
}
