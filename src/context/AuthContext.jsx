"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { request, signedOutEvent } from "@/components/app/constants";
import { clearPnwcData } from "@/components/app/usePnwcData";

export const AuthContext = createContext(null);

const authPaths = ["/login", "/account-access", "/signup"];
let cachedFor = null; // id of the account the shared data cache was loaded for

export function AuthProvider({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const isAuthPage = authPaths.includes(pathname);

  // Cached lists belong to whoever loaded them: drop them when a different
  // account signs in, so nobody sees the previous person's lists.
  const userId = user?.id || null;
  useEffect(() => {
    if (!userId) return;
    if (cachedFor && cachedFor !== userId) clearPnwcData();
    cachedFor = userId;
  }, [userId]);

  useEffect(() => {
    let mounted = true;

    async function loadUser() {
      try {
        const response = await request("/api/auth/me", { cache: "no-store" });
        const data = await response.json().catch(() => ({}));
        if (!mounted) return;
        setUser(response.ok ? data.user : null);

        if (!response.ok && !isAuthPage) {
          router.replace("/login");
        }
        if (response.ok && isAuthPage) {
          router.replace("/dashboard");
        }
      } catch (error) {
        if (!error.network) throw error;
        // Offline or server unreachable: keep the current page (the session
        // cookie may still be valid) and check again once the device reconnects.
        window.addEventListener("online", retryWhenOnline, { once: true });
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    function retryWhenOnline() {
      if (mounted) loadUser();
    }

    // An API call came back "Login required": re-check (which also clears a
    // dead cookie) and go to the login page.
    function handleSignedOut() {
      if (mounted && !isAuthPage) loadUser();
    }

    loadUser();
    window.addEventListener(signedOutEvent, handleSignedOut);
    return () => {
      mounted = false;
      window.removeEventListener("online", retryWhenOnline);
      window.removeEventListener(signedOutEvent, handleSignedOut);
    };
  }, [isAuthPage, router]);

  // Pass { redirect: false } to stay on the page (the login page may offer
  // fingerprint sign-in first) and call finishSignIn() afterwards.
  const login = useCallback(async function login(payload, { redirect = true } = {}) {
    const response = await request("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.message || "Login failed");
      error.status = response.status;
      const retryAfterSeconds = Number.parseInt(response.headers.get("Retry-After") || "", 10);
      if (response.status === 429 && Number.isFinite(retryAfterSeconds)) {
        error.retryAfterSeconds = Math.max(1, retryAfterSeconds);
      }
      throw error;
    }
    setUser(data.user);
    if (redirect) router.replace("/dashboard");
    return data.user;
  }, [router]);

  /** Signed in another way (fingerprint): store the user and open the app. */
  const finishSignIn = useCallback(function finishSignIn(signedInUser) {
    if (signedInUser) setUser(signedInUser);
    router.replace("/dashboard");
  }, [router]);

  const logout = useCallback(async function logout() {
    // Throws a readable error when offline; the session stays until it works.
    await request("/api/auth/logout", { method: "POST" });
    clearPnwcData();
    setUser(null);
    router.replace("/login");
  }, [router]);

  const refreshUser = useCallback(async function refreshUser() {
    const response = await request("/api/auth/me", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    setUser(response.ok ? data.user : null);
    return data.user;
  }, []);

  const value = useMemo(() => ({ user, loading, login, finishSignIn, logout, refreshUser }), [user, loading, login, finishSignIn, logout, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
