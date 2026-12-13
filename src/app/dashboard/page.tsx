"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Flame,
  Clock,
  BookOpen,
  Mic,
  MessageSquareText,
  CheckCircle2,
  Circle,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { LEVEL_META, type LevelId } from "@/lib/utils";
import { SEED_LESSONS, SEED_SCENARIOS } from "@/lib/content-data";
import { useAppStore } from "@/store/use-app-store";

const ROADMAP: LevelId[] = ["beginner", "intermediate", "pro", "fluency"];

export default function DashboardPage() {
  const language = useAppStore((s) => s.language);
  const storeLevel = useAppStore((s) => s.level);
  const streak = useAppStore((s) => s.streak);
  const todayMinutes = useAppStore((s) => s.todayMinutes);
  const dailyGoalMinutes = useAppStore((s) => s.dailyGoalMinutes);
  const completedLessons = useAppStore((s) => s.completedLessons);
  const completedScenarios = useAppStore((s) => s.completedScenarios);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentLevel: LevelId = (mounted && storeLevel) || "beginner";
  const currentIdx = ROADMAP.indexOf(currentLevel);
  const levelMeta = LEVEL_META[currentLevel];

  const goalPct = mounted
    ? Math.min(100, Math.round((todayMinutes / dailyGoalMinutes) * 100))
    : 40;

  const nextLesson =
    SEED_LESSONS.find((l) => !completedLessons.includes(l.slug)) ??
    SEED_LESSONS[0];
  const upcomingScenarios = SEED_SCENARIOS.slice(0, 3);

  return (
    <AppShell>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="space-y-6"
      >
        {/* Top Greeting & Current Level */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {language === "ta" ? "வணக்கம்!" : "Welcome back"}
            </h1>
            <p className="text-sm text-muted-foreground tamil-text">
              {language === "ta"
                ? "இன்றைக்குச் சில நிமிடங்கள் பேசலாம்."
                : "A few calm minutes of speaking today."}
            </p>
          </div>
          <Badge variant="default" className="mt-1 shrink-0">
            {language === "ta" ? levelMeta.ta : levelMeta.en}
          </Badge>
        </div>

        {/* Visual Roadmap */}
        <Card>
          <CardContent className="p-4 sm:p-5 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {language === "ta" ? "உங்கள் கற்றல் பாதை" : "Your roadmap"}
            </p>
            <ol
              className="grid grid-cols-4 gap-2"
              aria-label="English fluency roadmap"
            >
              {ROADMAP.map((lvl, idx) => {
                const isDone = idx < currentIdx;
                const isCurrent = idx === currentIdx;
                const meta = LEVEL_META[lvl];
                return (
                  <li
                    key={lvl}
                    className="flex flex-col items-center text-center gap-1.5"
                  >
                    <div
                      className={`h-2 w-full rounded-full transition-colors ${
                        isDone || isCurrent ? "bg-primary" : "bg-muted"
                      } ${isCurrent ? "opacity-100" : isDone ? "opacity-65" : ""}`}
                    />
                    <span
                      className={`text-[0.72rem] leading-tight ${
                        isCurrent
                          ? "font-semibold text-primary"
                          : isDone
                          ? "font-medium text-foreground/80"
                          : "text-muted-foreground"
                      }`}
                    >
                      {language === "ta" ? meta.ta : meta.en}
                    </span>
                  </li>
                );
              })}
            </ol>
          </CardContent>
        </Card>

        {/* Daily Goal & Streak */}
        <div className="grid grid-cols-2 gap-3">
          <Card>
            <CardContent className="p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
                {language === "ta" ? "இன்றைய இலக்கு" : "Daily goal"}
              </div>
              <p className="text-xl font-bold text-foreground tabular-nums">
                {mounted ? todayMinutes : 4}/{dailyGoalMinutes}{" "}
                <span className="text-xs font-medium text-muted-foreground">
                  {language === "ta" ? "நிமிடம்" : "min"}
                </span>
              </p>
              <Progress value={goalPct} label="Daily goal progress" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Flame className="h-4 w-4 text-warning" aria-hidden="true" />
                {language === "ta" ? "தொடர் நாட்கள்" : "Current streak"}
              </div>
              <p className="text-xl font-bold text-foreground tabular-nums">
                {mounted ? streak : 3}{" "}
                <span className="text-xs font-medium text-muted-foreground">
                  {language === "ta" ? "நாள்" : "days"}
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                {language === "ta"
                  ? "அருமையான தொடர்ச்சி!"
                  : "Keep it gentle & steady"}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Next Best Action (Primary CTA) */}
        <Card className="border-primary/25 bg-primary-soft/50">
          <CardContent className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="default">
                {language === "ta" ? "அடுத்த சிறந்த செயல்" : "Next Best Action"}
              </Badge>
              <span className="text-xs font-medium text-muted-foreground">
                {nextLesson.durationMin} {language === "ta" ? "நிமிடம்" : "min"}
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold text-foreground leading-snug">
                {language === "ta" ? nextLesson.titleTa : nextLesson.titleEn}
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed tamil-text">
                {language === "ta"
                  ? nextLesson.descriptionTa
                  : nextLesson.descriptionEn}
              </p>
            </div>

            <Link href={`/lesson/${nextLesson.slug}`} className="block">
              <Button size="lg" className="w-full">
                {language === "ta"
                  ? "தொடர்ந்து கற்க"
                  : "Continue Learning"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Dedicated AI Speaking Coach Quick Launch */}
        <Link href="/coach" className="block group">
          <Card className="border-border/90 bg-card hover:border-primary/40 transition-colors">
            <CardContent className="p-4 sm:p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary border border-primary/20 font-bold text-sm">
                  <span>மீ</span>
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-success border-2 border-card"
                  />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {language === "ta"
                        ? "மீராவுடன் பேசுங்கள் (AI Coach)"
                        : "Speak with Meera (AI Coach)"}
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground leading-snug tamil-text">
                    {language === "ta"
                      ? "நேர்காணல், அலுவலகம், அன்றாட உரையாடல் — குரல் வழியே திருத்தம்"
                      : "Voice & chat partner that analyzes your regular speaking patterns"}
                  </p>
                </div>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <MessageSquareText className="h-4 w-4" aria-hidden="true" />
              </span>
            </CardContent>
          </Card>
        </Link>

        {/* Upcoming Lessons */}
        <section className="space-y-3" aria-labelledby="lessons-heading">
          <h2
            id="lessons-heading"
            className="text-sm font-semibold text-foreground"
          >
            {language === "ta" ? "பாடங்கள்" : "Upcoming lessons"}
          </h2>
          <ul className="space-y-2">
            {SEED_LESSONS.map((lesson) => {
              const done = mounted && completedLessons.includes(lesson.slug);
              return (
                <li key={lesson.slug}>
                  <Link
                    href={`/lesson/${lesson.slug}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card px-4 py-3.5 hover:border-primary/40 hover:bg-accent/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {language === "ta" ? lesson.titleTa : lesson.titleEn}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {LEVEL_META[lesson.level][language]} · {lesson.durationMin}{" "}
                          {language === "ta" ? "நிமிடம்" : "min"}
                        </p>
                      </div>
                    </div>
                    {done ? (
                      <CheckCircle2
                        className="h-5 w-5 shrink-0 text-success"
                        aria-label="Completed"
                      />
                    ) : (
                      <Circle
                        className="h-5 w-5 shrink-0 text-border"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Real-Life Voice Role-Play Situations */}
        <section className="space-y-3" aria-labelledby="roleplay-heading">
          <div className="flex items-center justify-between">
            <h2
              id="roleplay-heading"
              className="text-sm font-semibold text-foreground"
            >
              {language === "ta" ? "குரல் சூழ்நிலைகள்" : "Voice role-play"}
            </h2>
            <Link
              href="/role-play"
              className="text-xs font-semibold text-primary hover:underline"
            >
              {language === "ta" ? "அனைத்தும்" : "See all"}
            </Link>
          </div>
          <ul className="space-y-2">
            {upcomingScenarios.map((sc) => {
              const done = mounted && completedScenarios.includes(sc.slug);
              return (
                <li key={sc.slug}>
                  <Link
                    href={`/role-play?scenario=${sc.slug}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card px-4 py-3.5 hover:border-primary/40 hover:bg-accent/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground">
                        <Mic className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {language === "ta" ? sc.titleTa : sc.titleEn}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {sc.interlocutorRole}
                        </p>
                      </div>
                    </div>
                    {done ? (
                      <CheckCircle2
                        className="h-5 w-5 shrink-0 text-success"
                        aria-label="Completed"
                      />
                    ) : (
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </motion.div>
    </AppShell>
  );
}
