"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  BookOpen,
  MessageSquareText,
  Mic,
  User,
  Globe,
  ArrowLeft,
  LogIn,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/use-app-store";
import { useAuth } from "@/components/auth-provider";
import { Progress } from "@/components/ui/progress";

interface AppShellProps {
  children: React.ReactNode;
  showNav?: boolean;
  progressValue?: number;
  progressLabel?: string;
  backHref?: string;
  backLabel?: string;
  hideBrand?: boolean;
}

export function AppShell({
  children,
  showNav = true,
  progressValue,
  progressLabel,
  backHref,
  backLabel,
  hideBrand = false,
}: AppShellProps) {
  const pathname = usePathname();
  const language = useAppStore((s) => s.language);
  const toggleLanguage = useAppStore((s) => s.toggleLanguage);
  const { isAuthenticated, userName } = useAuth();

  const navItems = [
    {
      href: "/dashboard",
      labelTa: "முகப்பு",
      labelEn: "Home",
      icon: Home,
    },
    {
      href: "/lesson/introducing-yourself",
      labelTa: "பாடம்",
      labelEn: "Lesson",
      icon: BookOpen,
      matchPrefix: "/lesson",
    },
    {
      href: "/coach",
      labelTa: "மீரா AI",
      labelEn: "Coach",
      icon: MessageSquareText,
      matchPrefix: "/coach",
    },
    {
      href: "/role-play",
      labelTa: "பயிற்சி",
      labelEn: "Role-Play",
      icon: Mic,
      matchPrefix: "/role-play",
    },
    {
      href: "/profile",
      labelTa: "சுயவிவரம்",
      labelEn: "Profile",
      icon: User,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-sm border-b border-border/60">
        <div className="app-container flex h-14 items-center justify-between gap-3">
          {backHref ? (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg px-1.5 py-1 -ml-1.5"
              aria-label={backLabel ?? "Back"}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{backLabel ?? (language === "ta" ? "பின்னால்" : "Back")}</span>
            </Link>
          ) : hideBrand ? (
            <div />
          ) : (
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-semibold tracking-tight text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg py-1"
            >
              <span
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground text-xs font-bold"
                aria-hidden="true"
              >
                பே
              </span>
              <span className="text-[0.95rem]">Pesalam</span>
            </Link>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={
                language === "ta"
                  ? "Switch instructions to English"
                  : "வழிமுறைகளைத் தமிழுக்கு மாற்றவும்"
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary/40 hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Globe className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>{language === "ta" ? "தமிழ் / EN" : "EN / தமிழ்"}</span>
            </button>

            {pathname !== "/auth/signin" && (
              isAuthenticated ? (
                <Link
                  href="/profile"
                  aria-label="Open profile"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft text-primary border border-primary/25 text-xs font-bold hover:bg-primary hover:text-primary-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {userName.charAt(0).toUpperCase()}
                </Link>
              ) : (
                <Link
                  href="/auth/signin"
                  className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <LogIn className="h-3 w-3" aria-hidden="true" />
                  <span>{language === "ta" ? "உள்நுழை" : "Login"}</span>
                </Link>
              )
            )}
          </div>
        </div>

        {typeof progressValue === "number" && (
          <div className="w-full">
            <Progress
              value={progressValue}
              label={progressLabel ?? "Progress"}
              className="h-1 rounded-none bg-muted/80"
            />
          </div>
        )}
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className={cn(
          "flex-1 app-container py-6 sm:py-8 focus:outline-none",
          showNav ? "pb-24" : "pb-10"
        )}
      >
        {children}
      </main>

      {showNav && (
        <nav
          aria-label="Primary navigation"
          className="fixed bottom-0 inset-x-0 z-30 border-t border-border/70 bg-card/95 backdrop-blur-sm"
        >
          <div className="app-container flex items-center justify-around h-16">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.matchPrefix
                ? pathname.startsWith(item.matchPrefix)
                : pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative flex flex-col items-center justify-center gap-0.5 rounded-xl px-2.5 sm:px-4 py-1.5 text-[0.7rem] sm:text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-w-[58px]",
                    isActive
                      ? "text-primary font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-5 w-5 transition-transform",
                      isActive && "scale-105"
                    )}
                    strokeWidth={isActive ? 2.25 : 1.75}
                    aria-hidden="true"
                  />
                  <span>{language === "ta" ? item.labelTa : item.labelEn}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="h-1 w-1 rounded-full bg-primary mt-0.5"
                    />
                  )}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
