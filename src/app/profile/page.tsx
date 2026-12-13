"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { motion } from "framer-motion";
import {
  Flame,
  Clock,
  Award,
  Volume2,
  LogIn,
  LogOut,
  RotateCcw,
  BarChart3,
  ArrowRight,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/components/auth-provider";
import { BEFORE_AFTER_SAMPLES } from "@/lib/content-data";
import { analyzeSpeakingPatterns } from "@/lib/coach-engine";
import { LEVEL_META, type LevelId } from "@/lib/utils";
import { speakText } from "@/lib/speech";
import { useAppStore } from "@/store/use-app-store";

export default function ProfilePage() {
  const { userName, userEmail, isAuthenticated } = useAuth();

  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const fontSize = useAppStore((s) => s.fontSize);
  const setFontSize = useAppStore((s) => s.setFontSize);
  const slowSpeech = useAppStore((s) => s.slowSpeech);
  const setSlowSpeech = useAppStore((s) => s.setSlowSpeech);
  const storeLevel = useAppStore((s) => s.level);
  const streak = useAppStore((s) => s.streak);
  const totalMinutes = useAppStore((s) => s.totalMinutes);
  const mistakeCounts = useAppStore((s) => s.mistakeCounts);
  const voiceHistory = useAppStore((s) => s.voiceHistory);
  const resetProgress = useAppStore((s) => s.resetProgress);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const level: LevelId = (mounted && storeLevel) || "beginner";
  const meta = LEVEL_META[level];
  const patterns = analyzeSpeakingPatterns(
    mounted ? voiceHistory.map((v) => v.userTranscript) : [],
    mounted ? mistakeCounts : {}
  );

  return (
    <AppShell>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="space-y-6"
      >
        {/* Profile Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary font-bold text-xl"
              aria-hidden="true"
            >
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-foreground truncate">
                {userName}
              </h1>
              <p className="text-xs text-muted-foreground truncate">
                {userEmail ??
                  (language === "ta"
                    ? "ஆஃப்லைன் கற்றல் பயன்முறை"
                    : "Offline learner mode")}
              </p>
            </div>
          </div>

          {isAuthenticated ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void signOut({ callbackUrl: "/" })}
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              {language === "ta" ? "வெளியேறு" : "Sign out"}
            </Button>
          ) : (
            <Link href="/auth/signin">
              <Button variant="outline" size="sm">
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                {language === "ta" ? "உள்நுழை" : "Sign in"}
              </Button>
            </Link>
          )}
        </div>

        {/* Core Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          <Card>
            <CardContent className="p-3.5 text-center space-y-1">
              <Award className="h-4 w-4 text-primary mx-auto" aria-hidden="true" />
              <p className="text-sm font-bold text-foreground leading-tight">
                {language === "ta" ? meta.ta : meta.en}
              </p>
              <p className="text-[0.7rem] text-muted-foreground">
                {language === "ta" ? "நிலை" : "Level"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3.5 text-center space-y-1">
              <Flame className="h-4 w-4 text-warning mx-auto" aria-hidden="true" />
              <p className="text-sm font-bold text-foreground tabular-nums">
                {mounted ? streak : 3} {language === "ta" ? "நாள்" : "d"}
              </p>
              <p className="text-[0.7rem] text-muted-foreground">
                {language === "ta" ? "தொடர்" : "Streak"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3.5 text-center space-y-1">
              <Clock className="h-4 w-4 text-primary mx-auto" aria-hidden="true" />
              <p className="text-sm font-bold text-foreground tabular-nums">
                {mounted ? totalMinutes : 24} {language === "ta" ? "நிமி" : "m"}
              </p>
              <p className="text-[0.7rem] text-muted-foreground">
                {language === "ta" ? "பேசிய நேரம்" : "Speaking"}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Regular Speaking Pattern Analysis */}
        <section className="space-y-3" aria-labelledby="patterns-heading">
          <div className="flex items-center justify-between">
            <h2
              id="patterns-heading"
              className="text-sm font-semibold text-foreground flex items-center gap-1.5"
            >
              <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" />
              {language === "ta"
                ? "உங்கள் வழக்கமான பேச்சுப் பழக்கங்கள்"
                : "Speaking pattern insights"}
            </h2>
            <Link
              href="/coach"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              {language === "ta" ? "மீராவுடன் பேசு" : "Talk to Meera"}
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
          <Card className="border-primary/20 bg-primary-soft/35">
            <CardContent className="p-4 sm:p-5 space-y-3">
              <p className="text-xs text-foreground/90 leading-relaxed tamil-text">
                {language === "ta"
                  ? patterns.focusSummaryTa
                  : patterns.focusSummaryEn}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-[0.72rem]">
                <Badge variant="outline" className="bg-card">
                  {patterns.totalTurns}{" "}
                  {language === "ta" ? "வாக்கியங்கள்" : "turns analyzed"}
                </Badge>
                <Badge variant="outline" className="bg-card">
                  {language === "ta" ? "சராசரி" : "Avg"} {patterns.averageWords}{" "}
                  {language === "ta" ? "சொற்கள்" : "words / turn"}
                </Badge>
              </div>
              {patterns.topHabits.length > 0 && (
                <ul className="space-y-1.5 pt-1">
                  {patterns.topHabits.map((habit) => (
                    <li
                      key={habit.code}
                      className="flex items-center justify-between rounded-xl border border-border/70 bg-card px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-foreground">
                        {language === "ta" ? habit.labelTa : habit.labelEn}
                      </span>
                      <span className="rounded-full bg-primary-soft px-2 py-0.5 font-semibold text-primary tabular-nums">
                        {habit.count}×
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Before / After Voice Comparison (mock data) */}
        <section className="space-y-3" aria-labelledby="before-after-heading">
          <div className="flex items-center justify-between">
            <h2
              id="before-after-heading"
              className="text-sm font-semibold text-foreground"
            >
              {language === "ta"
                ? "முன்பு / இப்போது — குரல் முன்னேற்றம்"
                : "Before & After comparison"}
            </h2>
            <Badge variant="outline">
              {language === "ta" ? "மாதிரி" : "Sample"}
            </Badge>
          </div>

          <div className="space-y-3">
            {BEFORE_AFTER_SAMPLES.map((sample) => (
              <Card key={sample.id}>
                <CardContent className="p-4 sm:p-5 space-y-3.5">
                  <p className="text-xs font-semibold text-muted-foreground">
                    {language === "ta" ? sample.labelTa : sample.labelEn}
                  </p>

                  <div className="rounded-xl bg-muted/60 p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
                        {language === "ta" ? "முன்பு" : "Before"} ·{" "}
                        {sample.beforeDurationSec}s
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          speakText(sample.beforeText, { slow: false })
                        }
                        aria-label="Play before sample"
                        className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Play
                      </button>
                    </div>
                    <p className="text-sm text-foreground/85">
                      “{sample.beforeText}”
                    </p>
                  </div>

                  <div className="rounded-xl bg-primary-soft/65 border border-primary/15 p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[0.7rem] font-semibold uppercase tracking-wider text-primary">
                        {language === "ta" ? "இப்போது" : "After"} ·{" "}
                        {sample.afterDurationSec}s
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          speakText(sample.afterText, { slow: slowSpeech })
                        }
                        aria-label="Play after sample"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Play
                      </button>
                    </div>
                    <p className="text-sm font-semibold text-foreground">
                      “{sample.afterText}”
                    </p>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {language === "ta"
                      ? sample.improvementTa
                      : sample.improvementEn}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Settings */}
        <section className="space-y-3" aria-labelledby="settings-heading">
          <h2
            id="settings-heading"
            className="text-sm font-semibold text-foreground"
          >
            {language === "ta" ? "அமைப்புகள்" : "Settings"}
          </h2>

          <Card>
            <CardContent className="p-4 sm:p-5 divide-y divide-border/70">
              {/* Language Toggle */}
              <div className="flex items-center justify-between gap-3 py-3 first:pt-0">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {language === "ta" ? "வழிமுறை மொழி" : "Instruction language"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {language === "ta"
                      ? "தமிழ் அல்லது ஆங்கிலம்"
                      : "Tamil or English prompts"}
                  </p>
                </div>
                <div className="flex rounded-lg border border-border p-0.5 bg-background">
                  {(["ta", "en"] as const).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setLanguage(lang)}
                      aria-pressed={language === lang}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                        language === lang
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {lang === "ta" ? "தமிழ்" : "English"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Size Selector */}
              <div className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {language === "ta" ? "எழுத்து அளவு" : "Font size"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {language === "ta"
                      ? "வாசிக்க எளிதான அளவைத் தேர்ந்தெடுக்கவும்"
                      : "Adjust reading comfort"}
                  </p>
                </div>
                <div className="flex rounded-lg border border-border p-0.5 bg-background">
                  {(
                    [
                      { id: "sm", label: "S" },
                      { id: "md", label: "M" },
                      { id: "lg", label: "L" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFontSize(opt.id)}
                      aria-pressed={fontSize === opt.id}
                      aria-label={`Set font size ${opt.id}`}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                        fontSize === opt.id
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Slow Speech Toggle */}
              <div className="flex items-center justify-between gap-3 py-3 last:pb-0">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {language === "ta" ? "மெதுவான உச்சரிப்பு" : "Slow playback"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {language === "ta"
                      ? "மாதிரி ஆடியோவை மெதுவாகக் கேட்க"
                      : "Play audio prompts slower"}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={slowSpeech}
                  onClick={() => setSlowSpeech(!slowSpeech)}
                  className={`relative h-6 w-11 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    slowSpeech ? "bg-primary" : "bg-border"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-card transition-transform ${
                      slowSpeech ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </CardContent>
          </Card>

          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            onClick={resetProgress}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {language === "ta"
              ? "உள்ளூர் முன்னேற்றத்தை மீட்டமை"
              : "Reset local progress"}
          </Button>
        </section>
      </motion.div>
    </AppShell>
  );
}
