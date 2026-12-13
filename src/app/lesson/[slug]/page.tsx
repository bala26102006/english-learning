"use client";

import React, { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Volume2,
  Mic,
  CheckCircle2,
  RotateCcw,
  Lightbulb,
  ArrowRight,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SpeakingModal } from "@/components/speaking-modal";
import { SEED_LESSONS } from "@/lib/content-data";
import { speakText } from "@/lib/speech";
import { useAppStore } from "@/store/use-app-store";

export default function LessonPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const language = useAppStore((s) => s.language);
  const slowSpeech = useAppStore((s) => s.slowSpeech);
  const completeLesson = useAppStore((s) => s.completeLesson);

  const lesson = useMemo(() => {
    const slug = params?.slug;
    return SEED_LESSONS.find((l) => l.slug === slug) ?? SEED_LESSONS[0];
  }, [params?.slug]);

  const [phraseIndex, setPhraseIndex] = useState(0);
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [exerciseChecked, setExerciseChecked] = useState<boolean | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const remainingWords = lesson.exercise.words.filter((word, idx) => {
    const usedCount = selectedWords.filter((w) => w === word).length;
    const seenBefore = lesson.exercise.words
      .slice(0, idx)
      .filter((w) => w === word).length;
    return seenBefore >= usedCount;
  });

  const handleAddWord = (word: string) => {
    setExerciseChecked(null);
    setSelectedWords((prev) => [...prev, word]);
  };

  const handleRemoveWord = (idx: number) => {
    setExerciseChecked(null);
    setSelectedWords((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCheckExercise = () => {
    const userSentence = selectedWords.join(" ").trim();
    const expectedSentence = lesson.exercise.answer.join(" ").trim();
    setExerciseChecked(userSentence === expectedSentence);
  };

  const handleResetExercise = () => {
    setSelectedWords([]);
    setExerciseChecked(null);
  };

  const handleFinishLesson = async () => {
    completeLesson(lesson.slug, lesson.durationMin);
    try {
      await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemType: "lesson",
          itemId: lesson.slug,
          score: exerciseChecked ? 100 : 85,
          minutes: lesson.durationMin,
        }),
      });
    } catch {
      // Offline — already persisted via Zustand localStorage
    }
    router.push("/dashboard");
  };

  const currentPhrase = lesson.phrases[phraseIndex];
  const progressValue = Math.round(
    ((phraseIndex + 1) / (lesson.phrases.length + 1)) * 100
  );

  return (
    <AppShell
      backHref="/dashboard"
      backLabel={language === "ta" ? "முகப்பு" : "Home"}
      progressValue={progressValue}
      progressLabel="Lesson progress"
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="space-y-6"
      >
        {/* Lesson Title */}
        <div className="space-y-2">
          <Badge variant="default">
            {lesson.durationMin} {language === "ta" ? "நிமிடப் பாடம்" : "min lesson"}
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-tight">
            {language === "ta" ? lesson.titleTa : lesson.titleEn}
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed tamil-text">
            {language === "ta" ? lesson.descriptionTa : lesson.descriptionEn}
          </p>
        </div>

        {/* Phrase Cards */}
        <section className="space-y-3" aria-labelledby="phrases-heading">
          <div className="flex items-center justify-between">
            <h2
              id="phrases-heading"
              className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
            >
              {language === "ta"
                ? `முக்கிய வாக்கியம் ${phraseIndex + 1}/${lesson.phrases.length}`
                : `Key phrase ${phraseIndex + 1} of ${lesson.phrases.length}`}
            </h2>
            <div className="flex gap-1.5">
              {lesson.phrases.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPhraseIndex(idx)}
                  aria-label={`Show phrase ${idx + 1}`}
                  className={`h-2 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    idx === phraseIndex ? "w-6 bg-primary" : "w-2 bg-border"
                  }`}
                />
              ))}
            </div>
          </div>

          <Card>
            <CardContent className="p-5 sm:p-6 space-y-4">
              <p className="text-xl sm:text-2xl font-semibold text-foreground leading-snug">
                {currentPhrase.en}
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed tamil-text">
                {currentPhrase.ta}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  variant="soft"
                  size="sm"
                  onClick={() =>
                    speakText(currentPhrase.en, { slow: slowSpeech })
                  }
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  {language === "ta" ? "கேட்டுப் பார்" : "Listen"}
                </Button>
                {phraseIndex < lesson.phrases.length - 1 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setPhraseIndex((p) => p + 1)}
                  >
                    {language === "ta" ? "அடுத்த வாக்கியம்" : "Next phrase"}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                )}
              </div>

              <div className="flex items-start gap-2.5 rounded-xl bg-warning-soft/70 px-3.5 py-3 text-xs text-foreground leading-relaxed">
                <Lightbulb
                  className="h-4 w-4 text-warning shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  {language === "ta"
                    ? currentPhrase.noteTa
                    : currentPhrase.noteEn}
                </span>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Simple Sentence-Formation Exercise */}
        <section className="space-y-3" aria-labelledby="exercise-heading">
          <h2
            id="exercise-heading"
            className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
          >
            {language === "ta" ? "வாக்கியம் அமைக்கவும்" : "Sentence exercise"}
          </h2>

          <Card>
            <CardContent className="p-5 sm:p-6 space-y-4">
              <p className="text-sm font-medium text-foreground leading-relaxed tamil-text">
                {language === "ta"
                  ? lesson.exercise.promptTa
                  : lesson.exercise.promptEn}
              </p>

              {/* Built sentence tray */}
              <div
                aria-live="polite"
                className="min-h-[3.25rem] flex flex-wrap gap-2 rounded-xl border border-dashed border-border bg-background p-3"
              >
                {selectedWords.length === 0 ? (
                  <span className="text-xs text-muted-foreground self-center">
                    {language === "ta"
                      ? "கீழே உள்ள சொற்களை வரிசையாகத் தட்டவும்…"
                      : "Tap words below in order…"}
                  </span>
                ) : (
                  selectedWords.map((word, idx) => (
                    <button
                      key={`${word}-${idx}`}
                      type="button"
                      onClick={() => handleRemoveWord(idx)}
                      className="rounded-lg bg-primary-soft px-3 py-1.5 text-sm font-semibold text-primary hover:bg-primary-soft/75 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {word}
                    </button>
                  ))
                )}
              </div>

              {/* Word bank */}
              <div className="flex flex-wrap gap-2">
                {remainingWords.map((word, idx) => (
                  <button
                    key={`${word}-bank-${idx}`}
                    type="button"
                    onClick={() => handleAddWord(word)}
                    className="rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground hover:border-primary/40 hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {word}
                  </button>
                ))}
              </div>

              {exerciseChecked === true && (
                <div className="flex items-center gap-2 rounded-xl bg-success-soft px-3.5 py-2.5 text-sm font-medium text-success">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {language === "ta"
                      ? "சரியாக அமைத்தீர்கள்!"
                      : "Perfect! That sentence is spot on."}
                  </span>
                </div>
              )}

              {exerciseChecked === false && (
                <div className="rounded-xl bg-warning-soft px-3.5 py-2.5 text-xs text-foreground">
                  {language === "ta"
                    ? lesson.exercise.hintTa
                    : lesson.exercise.hintEn}
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleResetExercise}
                  disabled={selectedWords.length === 0}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  {language === "ta" ? "மீண்டும்" : "Reset"}
                </Button>
                <Button
                  size="sm"
                  onClick={handleCheckExercise}
                  disabled={selectedWords.length === 0}
                >
                  {language === "ta" ? "சரிபார்" : "Check"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Primary "Try Speaking" Modal Trigger + Complete Lesson */}
        <div className="space-y-3 pt-2">
          <Button
            size="lg"
            variant="soft"
            className="w-full border border-primary/25"
            onClick={() => setModalOpen(true)}
          >
            <Mic className="h-5 w-5" aria-hidden="true" />
            {language === "ta" ? "பேசிப் பார் (Try Speaking)" : "Try Speaking"}
          </Button>

          <Button size="lg" className="w-full" onClick={() => void handleFinishLesson()}>
            {language === "ta"
              ? `பாடத்தை முடி (+${lesson.durationMin} நிமிடம்)`
              : `Complete lesson (+${lesson.durationMin} min)`}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </motion.div>

      <SpeakingModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        titleTa="பேசிப் பழகுங்கள்"
        titleEn="Try Speaking"
        promptTa={lesson.speakingPrompt.promptTa}
        promptEn={lesson.speakingPrompt.promptEn}
        sampleAnswer={lesson.speakingPrompt.sampleAnswer}
        contextSlug={lesson.slug}
      />
    </AppShell>
  );
}
