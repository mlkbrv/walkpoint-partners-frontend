"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { fetchPartnerProfile, fetchUserProfile, loginRequest } from "@/lib/api";
import { clearTokens, getAccessToken } from "@/lib/tokens";
import type { PartnerProfile, UserProfile } from "@/lib/types";

type AuthContextValue = {
  user: UserProfile | null;
  partnerProfile: PartnerProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshPartnerProfile: () => Promise<PartnerProfile | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [partnerProfile, setPartnerProfile] = useState<PartnerProfile | null>(
    null,
  );
  const [loading, setLoading] = useState(true);

  const refreshPartnerProfile = useCallback(async () => {
    try {
      const p = await fetchPartnerProfile();
      setPartnerProfile(p);
      return p;
    } catch {
      setPartnerProfile(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function boot() {
      const token = getAccessToken();
      if (!token) {
        setUser(null);
        setPartnerProfile(null);
        setLoading(false);
        return;
      }
      try {
        const [u, p] = await Promise.all([
          fetchUserProfile(),
          fetchPartnerProfile().catch(() => null),
        ]);
        if (cancelled) return;
        if (u.role !== "PARTNER") {
          clearTokens();
          setUser(null);
          setPartnerProfile(null);
        } else {
          setUser(u);
          setPartnerProfile(p);
        }
      } catch {
        if (!cancelled) {
          clearTokens();
          setUser(null);
          setPartnerProfile(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void boot();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      await loginRequest(email, password);
      const u = await fetchUserProfile();
      if (u.role !== "PARTNER") {
        clearTokens();
        throw new Error("This account does not have the PARTNER role.");
      }
      setUser(u);
      try {
        const p = await fetchPartnerProfile();
        setPartnerProfile(p);
      } catch {
        setPartnerProfile(null);
      }
      router.replace("/");
    },
    [router],
  );

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
    setPartnerProfile(null);
    router.replace("/login");
  }, [router]);

  const value = useMemo(
    () => ({
      user,
      partnerProfile,
      loading,
      login,
      logout,
      refreshPartnerProfile,
    }),
    [user, partnerProfile, loading, login, logout, refreshPartnerProfile],
  );

  useEffect(() => {
    if (loading) return;
    if (pathname === "/login" && user) router.replace("/");
  }, [loading, pathname, user, router]);

  return (
    <AuthContext.Provider value={value}>
      <div className="flex min-h-full flex-1 flex-col">{children}</div>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
