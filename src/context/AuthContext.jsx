"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { request } from "@/components/app/constants";

export const AuthContext = createContext(null);

const authPaths = ["/login", "/account-access", "/signup"];

export function AuthProvider({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const isAuthPage = authPaths.includes(pathname);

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

    loadUser();
    return () => {
      mounted = false;
      window.removeEventListener("online", retryWhenOnline);
    };
  }, [isAuthPage, router]);

  const login = useCallback(async function login(payload) {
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
    router.replace("/dashboard");
  }, [router]);

  const logout = useCallback(async function logout() {
    // Throws a readable error when offline; the session stays until it works.
    await request("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.replace("/login");
  }, [router]);

  const refreshUser = useCallback(async function refreshUser() {
    const response = await request("/api/auth/me", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    setUser(response.ok ? data.user : null);
    return data.user;
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout, refreshUser }), [user, loading, login, logout, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
