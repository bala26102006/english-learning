"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, RotateCcw } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { LEVEL_META, type LevelId } from "@/lib/utils";
import { useAppStore } from "@/store/use-app-store";

export default function PlacementResultPage() {
  const language = useAppStore((s) => s.language);
  const placementResult = useAppStore((s) => s.placementResult);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <AppShell showNav={false}>
        <div className="py-20 text-center text-sm text-muted-foreground">
          Loading…
        </div>
      </AppShell>
    );
  }

  const level: LevelId = placementResult?.level ?? "beginner";
  const meta = LEVEL_META[level];
  const overall = placementResult?.overallScore ?? 55;

  const breakdown = [
    {
      labelTa: "இலக்கணம்",
      labelEn: "Grammar",
      score: placementResult?.grammarScore ?? 50,
    },
    {
      labelTa: "சொற்கள்",
      labelEn: "Vocabulary",
      score: placementResult?.vocabScore ?? 50,
    },
    {
      labelTa: "மொழிபெயர்ப்பு",
      labelEn: "Translation",
      score: placementResult?.writingScore ?? 50,
    },
    {
      labelTa: "பேசுதல்",
      labelEn: "Speaking",
      score: placementResult?.speakingScore ?? 50,
    },
    {
      labelTa: "நிஜ சூழ்நிலைகள்",
      labelEn: "Real situations",
      score: placementResult?.situationScore ?? 60,
    },
  ];

  return (
    <AppShell showNav={false} progressValue={100} progressLabel="Placement complete">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-6 max-w-lg mx-auto py-4"
      >
        {/* Result Hero */}
        <Card className="border-primary/20 bg-primary-soft/45 text-center">
          <CardContent className="p-6 sm:p-8 space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              {language === "ta" ? "உங்கள் நிலை" : "Your recommended level"}
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              {language === "ta" ? meta.ta : meta.en}
            </h1>
            <div className="flex items-center justify-center gap-2">
              <Badge variant="default">CEFR {meta.cefr}</Badge>
              <Badge variant="secondary">{overall}%</Badge>
            </div>
            <p className="pt-2 text-sm text-foreground/85 leading-relaxed tamil-text">
              {placementResult
                ? language === "ta"
                  ? placementResult.rationaleTa
                  : placementResult.rationaleEn
                : language === "ta"
                ? meta.descriptionTa
                : meta.descriptionEn}
            </p>
          </CardContent>
        </Card>

        {/* Skill Breakdown */}
        <Card>
          <CardContent className="p-5 sm:p-6 space-y-4">
            <h2 className="text-sm font-semibold text-foreground">
              {language === "ta" ? "திறன் பகுப்பாய்வு" : "Skill breakdown"}
            </h2>
            <div className="space-y-3.5">
              {breakdown.map((item) => (
                <div key={item.labelEn} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">
                      {language === "ta" ? item.labelTa : item.labelEn}
                    </span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {item.score}%
                    </span>
                  </div>
                  <Progress value={item.score} label={item.labelEn} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="space-y-2.5 pt-2">
          <Link href="/dashboard" className="block">
            <Button size="lg" className="w-full">
              {language === "ta"
                ? "கற்றல் பாதையைத் தொடங்கு"
                : "Start Learning Path"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Link>
          <Link href="/placement" className="block">
            <Button variant="ghost" className="w-full text-muted-foreground">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {language === "ta" ? "மீண்டும் சோதிக்கவும்" : "Retake placement test"}
            </Button>
          </Link>
        </div>
      </motion.div>
    </AppShell>
  );
}
