"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Mic,
  MicOff,
  Volume2,
  ArrowRight,
  SkipForward,
  Check,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VoiceWaveform } from "@/components/ui/voice-waveform";
import {
  PLACEMENT_QUESTIONS,
  type SeedPlacementQuestion,
} from "@/lib/content-data";
import {
  computePlacementLevel,
  gradeSituationResponse,
  gradeSpeakingMatch,
  gradeTranslation,
} from "@/lib/ai-feedback";
import {
  speakText,
  startSpeechRecognition,
  type SpeechRecognitionInstance,
} from "@/lib/speech";
import { useAppStore } from "@/store/use-app-store";

interface AnswerEntry {
  code: string;
  selectedIndex?: number | null;
  text?: string;
  skipped?: boolean;
}

const KIND_LABELS: Record<
  SeedPlacementQuestion["kind"],
  { ta: string; en: string }
> = {
  grammar: { ta: "இலக்கணம்", en: "Grammar" },
  vocab: { ta: "சொற்கள்", en: "Vocabulary" },
  translation: { ta: "மொழிபெயர்ப்பு", en: "Translation" },
  speaking: { ta: "குரல் பயிற்சி", en: "Speaking" },
  situation: { ta: "நிஜ சூழ்நிலை", en: "Real situation" },
};

export default function PlacementPage() {
  const router = useRouter();
  const language = useAppStore((s) => s.language);
  const slowSpeech = useAppStore((s) => s.slowSpeech);
  const setPlacementResult = useAppStore((s) => s.setPlacementResult);

  const [questions, setQuestions] = useState<SeedPlacementQuestion[]>(
    PLACEMENT_QUESTIONS
  );
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerEntry[]>([]);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [textInput, setTextInput] = useState("");
  const [listening, setListening] = useState(false);
  const [micStatus, setMicStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Load questions from DB API with seamless offline fallback
  useEffect(() => {
    let active = true;
    fetch("/api/placement")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.questions?.length) {
          setQuestions(data.questions as SeedPlacementQuestion[]);
        }
      })
      .catch(() => {
        // Offline — keep PLACEMENT_QUESTIONS seed
      });
    return () => {
      active = false;
      recognitionRef.current?.abort();
    };
  }, []);

  const current = questions[index];
  const progressPercent = Math.round(((index + 1) / questions.length) * 100);
  const isMcq = current.kind === "grammar" || current.kind === "vocab";
  const isSpeaking = current.kind === "speaking";
  const canSubmit = isMcq ? selectedOption !== null : textInput.trim().length > 0;

  const handleToggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    setMicStatus(
      language === "ta" ? "கேட்கிறேன்… பேசுங்கள்" : "Listening… speak now"
    );
    setListening(true);
    recognitionRef.current = startSpeechRecognition({
      onResult: (finalText) => {
        setTextInput(finalText);
        setListening(false);
        setMicStatus(
          language === "ta" ? "பதிவானது! சரிபார்த்து தொடரலாம்." : "Captured! Ready to continue."
        );
      },
      onError: (code) => {
        setListening(false);
        setMicStatus(
          code === "unsupported"
            ? language === "ta"
              ? "மைக் ஆதரவு இல்லை — கீழே தட்டச்சு செய்யவும்."
              : "Mic unavailable here — please type below."
            : language === "ta"
            ? "மீண்டும் மைக்கைத் தட்டவும் அல்லது தட்டச்சு செய்யவும்."
            : "Tap the mic again or type your response."
        );
      },
      onEnd: () => setListening(false),
    });
  };

  const finishPlacement = async (finalAnswers: AnswerEntry[]) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/placement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: finalAnswers }),
      });
      if (!res.ok) throw new Error("API failed");
      const data = await res.json();
      setPlacementResult(data);
    } catch {
      // Offline scoring fallback
      const buckets: Record<string, number[]> = {
        grammar: [],
        vocab: [],
        translation: [],
        speaking: [],
        situation: [],
      };
      const byCode = new Map(questions.map((q) => [q.code, q]));
      for (const ans of finalAnswers) {
        const q = byCode.get(ans.code);
        if (!q) continue;
        let score = 0;
        if (!ans.skipped) {
          if (q.kind === "grammar" || q.kind === "vocab") {
            score = ans.selectedIndex === q.correctIndex ? 100 : 0;
          } else if (q.kind === "translation") {
            score = gradeTranslation(ans.text ?? "", q.accepted ?? [], q.keywords ?? []);
          } else if (q.kind === "speaking") {
            score = gradeSpeakingMatch(q.contextAudio ?? q.promptEn, ans.text ?? "");
          } else if (q.kind === "situation") {
            score = gradeSituationResponse(
              ans.text ?? "",
              q.keywords ?? [],
              Boolean(q.requiresPolite)
            );
          }
        }
        buckets[q.kind].push(score);
      }
      const avg = (arr: number[]) =>
        arr.length === 0 ? 0 : Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
      const grammarScore = avg(buckets.grammar);
      const vocabScore = avg(buckets.vocab);
      const writingScore = avg(buckets.translation);
      const speakingScore = avg(buckets.speaking);
      const situationScore = avg(buckets.situation);
      const computed = computePlacementLevel({
        grammarScore,
        vocabScore,
        writingScore,
        speakingScore,
        situationScore,
      });
      setPlacementResult({
        ...computed,
        grammarScore,
        vocabScore,
        writingScore,
        speakingScore,
        situationScore,
        completedAt: new Date().toISOString(),
      });
    }
    router.push("/placement/result");
  };

  const handleAdvance = (skipped = false) => {
    recognitionRef.current?.abort();
    setListening(false);
    const entry: AnswerEntry = {
      code: current.code,
      selectedIndex: isMcq && !skipped ? selectedOption : null,
      text: !isMcq && !skipped ? textInput.trim() : "",
      skipped,
    };
    const nextAnswers = [...answers, entry];
    setAnswers(nextAnswers);
    setSelectedOption(null);
    setTextInput("");
    setMicStatus("");

    if (index + 1 >= questions.length) {
      void finishPlacement(nextAnswers);
    } else {
      setIndex(index + 1);
    }
  };

  const kindLabel = KIND_LABELS[current.kind];

  return (
    <AppShell
      showNav={false}
      backHref="/"
      backLabel={language === "ta" ? "வெளியேறு" : "Exit"}
      progressValue={progressPercent}
      progressLabel={`Question ${index + 1} of ${questions.length}`}
    >
      <div className="flex min-h-[calc(100vh-10rem)] flex-col justify-between max-w-lg mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.code}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="space-y-6 pt-2"
          >
            {/* Meta row */}
            <div className="flex items-center justify-between gap-2">
              <Badge variant="default">
                {language === "ta" ? kindLabel.ta : kindLabel.en}
              </Badge>
              <span className="text-xs font-medium text-muted-foreground tabular-nums">
                {index + 1} / {questions.length}
              </span>
            </div>

            {/* Prompt */}
            <div className="space-y-2.5">
              {current.promptTa && (
                <p className="text-sm text-muted-foreground leading-relaxed tamil-text">
                  {current.promptTa}
                </p>
              )}
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground leading-snug">
                {current.promptEn}
              </h1>
            </div>

            {/* Audio preview for speaking question */}
            {isSpeaking && (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-5">
                <Button
                  variant="soft"
                  size="sm"
                  onClick={() =>
                    speakText(current.contextAudio ?? current.promptEn, {
                      slow: slowSpeech,
                    })
                  }
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  {language === "ta" ? "வாக்கியத்தைக் கேள்" : "Listen to sentence"}
                </Button>

                <VoiceWaveform active={listening} className="h-10" />

                <button
                  type="button"
                  onClick={handleToggleMic}
                  aria-pressed={listening}
                  aria-label={listening ? "Stop recording" : "Start recording"}
                  className={`flex h-16 w-16 items-center justify-center rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                    listening
                      ? "bg-destructive text-destructive-foreground scale-105"
                      : "bg-primary text-primary-foreground hover:bg-primary/90 active:scale-95"
                  }`}
                >
                  {listening ? (
                    <MicOff className="h-7 w-7" aria-hidden="true" />
                  ) : (
                    <Mic className="h-7 w-7" aria-hidden="true" />
                  )}
                </button>
                <p
                  aria-live="polite"
                  className="text-xs text-muted-foreground text-center"
                >
                  {micStatus ||
                    (language === "ta"
                      ? "மைக்கைத் தட்டிப் பேசுங்கள் அல்லது கீழே தட்டச்சு செய்யவும்"
                      : "Tap the mic to speak, or type below")}
                </p>
              </div>
            )}

            {/* Answer area */}
            {isMcq ? (
              <div className="space-y-2.5" role="radiogroup" aria-label="Answer options">
                {current.options?.map((option, optIdx) => {
                  const selected = selectedOption === optIdx;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setSelectedOption(optIdx)}
                      className={`w-full flex items-center justify-between rounded-xl border px-4 py-3.5 text-left text-[0.95rem] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        selected
                          ? "border-primary bg-primary-soft text-primary"
                          : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-accent/40"
                      }`}
                    >
                      <span>{option}</span>
                      {selected && (
                        <Check className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                <label htmlFor="placement-answer" className="sr-only">
                  Your answer
                </label>
                <textarea
                  id="placement-answer"
                  rows={3}
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder={
                    language === "ta"
                      ? "உங்கள் பதிலை ஆங்கிலத்தில் எழுதுங்கள்…"
                      : "Write your answer in English…"
                  }
                  className="w-full rounded-2xl border border-input bg-card px-4 py-3.5 text-[0.95rem] text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                />
                {current.kind === "situation" && (
                  <p className="text-xs text-muted-foreground">
                    {language === "ta"
                      ? "மரியாதையான சொற்கள் (please, could, excuse me) உதவும்."
                      : "Tip: polite phrases like “please” or “could you” score higher."}
                  </p>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Bottom Single Primary Action */}
        <div className="space-y-2.5 pt-8">
          <Button
            size="lg"
            className="w-full"
            disabled={!canSubmit || submitting}
            onClick={() => handleAdvance(false)}
          >
            {submitting
              ? language === "ta"
                ? "மதிப்பிடுகிறேன்…"
                : "Calculating your level…"
              : index + 1 === questions.length
              ? language === "ta"
                ? "முடிவைப் பார்"
                : "See my level"
              : language === "ta"
              ? "அடுத்து"
              : "Next"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            className="w-full text-muted-foreground"
            disabled={submitting}
            onClick={() => handleAdvance(true)}
          >
            <SkipForward className="h-4 w-4" aria-hidden="true" />
            {language === "ta" ? "தெரியாது — தாண்டு" : "I don’t know"}
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
