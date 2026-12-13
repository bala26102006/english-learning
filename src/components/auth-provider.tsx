"use client";

import React, { createContext, useContext, useEffect } from "react";
import { SessionProvider, useSession } from "next-auth/react";
import { useAppStore } from "@/store/use-app-store";

interface AuthContextValue {
  userName: string;
  userEmail: string | null;
  isAuthenticated: boolean;
  status: "loading" | "authenticated" | "unauthenticated";
}

const AuthContext = createContext<AuthContextValue>({
  userName: "Guest Learner",
  userEmail: null,
  isAuthenticated: false,
  status: "unauthenticated",
});

function AuthContextBridge({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const fontSize = useAppStore((s) => s.fontSize);

  // Sync user's preferred font size onto document root
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.fontSize = fontSize;
  }, [fontSize]);

  const value: AuthContextValue = {
    userName: session?.user?.name || "Learner",
    userEmail: session?.user?.email || null,
    isAuthenticated: status === "authenticated",
    status,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AuthContextBridge>{children}</AuthContextBridge>
    </SessionProvider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
