"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Mic,
  MicOff,
  Volume2,
  RotateCcw,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { VoiceWaveform } from "@/components/ui/voice-waveform";
import { SEED_SCENARIOS, type SeedScenario } from "@/lib/content-data";
import {
  generateRecastFeedback,
  type RecastFeedback,
} from "@/lib/ai-feedback";
import {
  speakText,
  startSpeechRecognition,
  type SpeechRecognitionInstance,
} from "@/lib/speech";
import { useAppStore } from "@/store/use-app-store";

function RolePlayInner() {
  const searchParams = useSearchParams();
  const initialSlug = searchParams.get("scenario");

  const language = useAppStore((s) => s.language);
  const slowSpeech = useAppStore((s) => s.slowSpeech);
  const mistakeCounts = useAppStore((s) => s.mistakeCounts);
  const recordFeedback = useAppStore((s) => s.recordFeedback);
  const completeScenario = useAppStore((s) => s.completeScenario);

  const [selectedSlug, setSelectedSlug] = useState<string>(
    initialSlug && SEED_SCENARIOS.some((s) => s.slug === initialSlug)
      ? initialSlug
      : SEED_SCENARIOS[0].slug
  );
  const scenario: SeedScenario =
    SEED_SCENARIOS.find((s) => s.slug === selectedSlug) ?? SEED_SCENARIOS[0];

  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [transcript, setTranscript] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [feedback, setFeedback] = useState<RecastFeedback | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [previousErrorCode, setPreviousErrorCode] = useState<string | null>(
    null
  );
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const handleSelectScenario = (slug: string) => {
    recognitionRef.current?.abort();
    setListening(false);
    setSelectedSlug(slug);
    setTranscript("");
    setInterimText("");
    setFeedback(null);
    setPreviousErrorCode(null);
    setStatusMessage("");
  };

  const analyzeResponse = async (text: string) => {
    const cleaned = text.trim();
    if (!cleaned) return;
    setSubmitting(true);

    let result: RecastFeedback;
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: cleaned,
          contextType: "scenario",
          contextSlug: scenario.slug,
          modelAnswer: scenario.modelAnswer,
          previousErrorCode,
          mistakeCounts,
        }),
      });
      if (!res.ok) throw new Error("API error");
      result = (await res.json()) as RecastFeedback;
    } catch {
      result = generateRecastFeedback(cleaned, {
        modelAnswer: scenario.modelAnswer,
        previousErrorCode,
        mistakeCounts,
        contextType: "scenario",
      });
    }

    setFeedback(result);
    setPreviousErrorCode(result.errorCode);
    recordFeedback({
      contextType: "scenario",
      contextId: scenario.slug,
      userTranscript: cleaned,
      recast: result.recast,
      errorCode: result.errorCode,
    });
    completeScenario(scenario.slug, 3);
    setSubmitting(false);
  };

  const handleToggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    setInterimText("");
    setFeedback(null);
    setStatusMessage(
      language === "ta"
        ? "கேட்கிறேன்… இயல்பாகப் பேசுங்கள்"
        : "Listening… speak naturally"
    );
    setListening(true);

    recognitionRef.current = startSpeechRecognition({
      onInterim: (text) => setInterimText(text),
      onResult: (finalText) => {
        setTranscript(finalText);
        setInterimText("");
        setListening(false);
        setStatusMessage("");
        void analyzeResponse(finalText);
      },
      onError: (code) => {
        setListening(false);
        setStatusMessage(
          code === "unsupported"
            ? language === "ta"
              ? "இந்த உலாவியில் மைக் ஆதரவு இல்லை — கீழே தட்டச்சு செய்யலாம்."
              : "Mic is not supported here — type your reply below."
            : language === "ta"
            ? "மீண்டும் மைக்கைத் தட்டவும் அல்லது கீழே தட்டச்சு செய்யவும்."
            : "Tap the mic again or type your reply below."
        );
      },
      onEnd: () => setListening(false),
    });
  };

  const handleTryAgain = () => {
    recognitionRef.current?.abort();
    setListening(false);
    setTranscript("");
    setInterimText("");
    setFeedback(null);
    setStatusMessage("");
  };

  return (
    <AppShell>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="space-y-5"
      >
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {language === "ta" ? "குரல் பயிற்சி" : "Voice Role-Play"}
          </h1>
          <p className="text-sm text-muted-foreground tamil-text">
            {language === "ta"
              ? "நிஜ வாழ்க்கைச் சூழ்நிலையில் பேசி, மென்மையான திருத்தம் பெறுங்கள்."
              : "Practice real-life conversations and get a gentler, more natural phrasing."}
          </p>
        </div>

        {/* Scenario Chips */}
        <div
          className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1"
          role="tablist"
          aria-label="Choose a role-play scenario"
        >
          {SEED_SCENARIOS.map((sc) => {
            const active = sc.slug === scenario.slug;
            return (
              <button
                key={sc.slug}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectScenario(sc.slug)}
                className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                }`}
              >
                {language === "ta" ? sc.titleTa : sc.titleEn}
              </button>
            );
          })}
        </div>

        {/* Situation Card */}
        <Card>
          <CardContent className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="default">{scenario.interlocutorRole}</Badge>
              <button
                type="button"
                onClick={() => speakText(scenario.openerEn, { slow: slowSpeech })}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                {language === "ta" ? "கேள்" : "Play prompt"}
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xl font-semibold text-foreground leading-snug">
                “{scenario.openerEn}”
              </p>
              <p className="text-sm text-muted-foreground tamil-text">
                {language === "ta" ? scenario.contextTa : scenario.contextEn}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Speaking / Listening Stage */}
        {!feedback ? (
          <Card className="bg-card">
            <CardContent className="p-5 sm:p-6 flex flex-col items-center gap-4">
              <VoiceWaveform active={listening} />

              <button
                type="button"
                onClick={handleToggleMic}
                aria-pressed={listening}
                aria-label={
                  listening ? "Stop recording" : "Speak your response"
                }
                className={`flex h-20 w-20 items-center justify-center rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                  listening
                    ? "bg-destructive text-destructive-foreground scale-105"
                    : "bg-primary text-primary-foreground hover:bg-primary/90 active:scale-95"
                }`}
              >
                {listening ? (
                  <MicOff className="h-8 w-8" aria-hidden="true" />
                ) : (
                  <Mic className="h-8 w-8" aria-hidden="true" />
                )}
              </button>

              <div className="text-center space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  {listening
                    ? language === "ta"
                      ? "கேட்கிறேன்…"
                      : "Listening…"
                    : language === "ta"
                    ? "பதில் சொல்ல “பேசு” தட்டவும்"
                    : "Tap Speak to respond"}
                </p>
                <p
                  aria-live="polite"
                  className="text-xs text-muted-foreground min-h-[1rem]"
                >
                  {interimText
                    ? `“${interimText}”`
                    : statusMessage ||
                      (language === "ta"
                        ? "அல்லது கீழே தட்டச்சு செய்யலாம்"
                        : "Or type your response below")}
                </p>
              </div>

              <div className="w-full space-y-2.5 pt-1">
                <label htmlFor="roleplay-input" className="sr-only">
                  Your spoken or typed response
                </label>
                <textarea
                  id="roleplay-input"
                  rows={2}
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder="e.g., Myself Bala. I want this job."
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                />
                <Button
                  className="w-full"
                  disabled={!transcript.trim() || submitting}
                  onClick={() => void analyzeResponse(transcript)}
                >
                  {submitting
                    ? language === "ta"
                      ? "பரிசோதிக்கிறேன்…"
                      : "Reviewing…"
                    : language === "ta"
                    ? "பதிலைச் சரிபார்"
                    : "Get Feedback"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          /* Feedback Comparison View */
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3"
            aria-live="polite"
          >
            {/* User's Sentence */}
            <Card>
              <CardContent className="p-4 sm:p-5 space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  {language === "ta" ? "நீங்கள் சொன்னது" : "What you said"}
                </p>
                <p className="text-base font-medium text-foreground">
                  “{transcript}”
                </p>
              </CardContent>
            </Card>

            {/* AI Better Way */}
            <Card className="border-primary/25 bg-primary-soft/55">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                  <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {language === "ta" ? feedback.praiseTa : feedback.praiseEn}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {language === "ta"
                      ? "இன்னும் இயல்பான வழி (Better Way):"
                      : "Better Way:"}
                  </p>
                  <p className="text-lg font-semibold text-foreground leading-snug">
                    “{feedback.recast ?? scenario.modelAnswer}”
                  </p>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    speakText(feedback.recast ?? scenario.modelAnswer, {
                      slow: slowSpeech,
                    })
                  }
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  {language === "ta" ? "மீண்டும் கேள்" : "Replay"}
                </Button>

                {(feedback.tipTa || feedback.tipEn) && (
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {language === "ta" ? feedback.tipTa : feedback.tipEn}
                  </p>
                )}

                {feedback.improved && (
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-success">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {language === "ta"
                        ? "முன்னேற்றம்! அந்தப் பிழை சரியாகிவிட்டது."
                        : "Nice improvement from your last try!"}
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>

            <Button size="lg" className="w-full" onClick={handleTryAgain}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {language === "ta" ? "மீண்டும் முயலுங்கள்" : "Try Again"}
            </Button>
          </motion.div>
        )}
      </motion.div>
    </AppShell>
  );
}

export default function RolePlayPage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <div className="py-16 text-center text-sm text-muted-foreground">
            Loading role-play…
          </div>
        </AppShell>
      }
    >
      <RolePlayInner />
    </Suspense>
  );
}
