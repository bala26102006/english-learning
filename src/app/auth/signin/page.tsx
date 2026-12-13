"use client";

import React, { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Eye, EyeOff, ArrowRight, Sparkles, Lock } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAppStore } from "@/store/use-app-store";

type AuthMode = "login" | "register";

export default function SignInPage() {
  const router = useRouter();
  const language = useAppStore((s) => s.language);

  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleUseDemo = () => {
    setMode("login");
    setEmail("learner@pesalam.app");
    setPassword("pesalam123");
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "register") {
        const regRes = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });
        const regData = (await regRes.json()) as { error?: string };
        if (!regRes.ok) {
          setError(
            regData.error ??
              (language === "ta"
                ? "கணக்கை உருவாக்க முடியவில்லை."
                : "Could not create account.")
          );
          setLoading(false);
          return;
        }
      }

      const res = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      setLoading(false);
      if (res?.error) {
        setError(
          language === "ta"
            ? "மின்னஞ்சல் அல்லது கடவுச்சொல் தவறானது."
            : "Invalid email or password."
        );
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setLoading(false);
      setError(
        language === "ta"
          ? "தொடர்புப் பிழை. மீண்டும் முயலுங்கள்."
          : "Network error. Please try again."
      );
    }
  };

  return (
    <AppShell
      showNav={false}
      backHref="/"
      backLabel={language === "ta" ? "முகப்பு" : "Home"}
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="max-w-sm mx-auto py-6 sm:py-10 space-y-6"
      >
        {/* Heading */}
        <div className="text-center space-y-2.5">
          <div
            className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-bold text-lg shadow-[0_6px_18px_-8px_rgba(91,44,111,0.55)]"
            aria-hidden="true"
          >
            பே
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {mode === "login"
              ? language === "ta"
                ? "மீண்டும் வருக!"
                : "Welcome back"
              : language === "ta"
              ? "புதிய கணக்கு உருவாக்குங்கள்"
              : "Create your account"}
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed tamil-text">
            {mode === "login"
              ? language === "ta"
                ? "உங்கள் கற்றல் முன்னேற்றம் மற்றும் மீரா AI உரையாடல்களைத் தொடருங்கள்."
                : "Sign in to sync your streak, lessons, and Meera coaching history."
              : language === "ta"
              ? "உங்கள் ஆங்கிலப் பயணத்தைத் தொடங்க சில வினாடிகள் போதும்."
              : "Save your placement level and speaking patterns securely."}
          </p>
        </div>

        <Card className="border-border/90 shadow-[0_8px_28px_-18px_rgba(35,27,38,0.22)]">
          <CardContent className="p-5 sm:p-6 space-y-5">
            {/* Tab Switcher */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 rounded-xl bg-muted/80 p-1 gap-1"
            >
              {(
                [
                  { id: "login", ta: "உள்நுழை", en: "Sign in" },
                  { id: "register", ta: "புதிய கணக்கு", en: "Create account" },
                ] as const
              ).map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setMode(tab.id);
                      setError("");
                    }}
                    className={`rounded-lg py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      active
                        ? "bg-card text-primary shadow-[0_1px_2px_rgba(35,27,38,0.08)]"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {language === "ta" ? tab.ta : tab.en}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-name"
                    className="text-xs font-semibold text-foreground"
                  >
                    {language === "ta" ? "பெயர்" : "Your name"}
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={language === "ta" ? "உங்கள் பெயர்" : "e.g., Bala"}
                    className="w-full h-11 rounded-xl border border-input bg-background/70 px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:bg-card"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-email"
                  className="text-xs font-semibold text-foreground"
                >
                  {language === "ta" ? "மின்னஞ்சல்" : "Email address"}
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 rounded-xl border border-input bg-background/70 px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:bg-card"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-password"
                  className="text-xs font-semibold text-foreground"
                >
                  {language === "ta" ? "கடவுச்சொல்" : "Password"}
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "register"
                        ? language === "ta"
                          ? "குறைந்தது 6 எழுத்துகள்"
                          : "At least 6 characters"
                        : "••••••••"
                    }
                    className="w-full h-11 rounded-xl border border-input bg-background/70 pl-3.5 pr-11 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:bg-card"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-destructive/25 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
                >
                  {error}
                </div>
              )}

              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading
                  ? language === "ta"
                    ? "செயலாக்குகிறது…"
                    : "Please wait…"
                  : mode === "login"
                  ? language === "ta"
                    ? "உள்நுழைக"
                    : "Sign in"
                  : language === "ta"
                  ? "கணக்கை உருவாக்கு"
                  : "Create account"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </form>

            {/* Demo quick-fill */}
            {mode === "login" && (
              <button
                type="button"
                onClick={handleUseDemo}
                className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-warning/30 bg-warning-soft/75 px-3 py-2 text-xs font-semibold text-warning hover:bg-warning-soft transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {language === "ta"
                  ? "மாதிரி கணக்கை நிரப்பு (Demo)"
                  : "Fill demo account (learner@pesalam.app)"}
              </button>
            )}

            <div className="relative flex items-center justify-center py-0.5">
              <span className="border-t border-border w-full" />
              <span className="bg-card px-2.5 text-[0.7rem] font-medium uppercase tracking-wider text-muted-foreground absolute">
                {language === "ta" ? "அல்லது" : "or"}
              </span>
            </div>

            <Button
              variant="outline"
              className="w-full"
              onClick={() =>
                void signIn("firefox", { callbackUrl: "/dashboard" })
              }
            >
              <Lock className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
              {language === "ta"
                ? "Firefox Accounts மூலம் உள்நுழை"
                : "Sign in with Firefox"}
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </AppShell>
  );
}
