"use client";

import React, { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Volume2, X, Sparkles, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VoiceWaveform } from "@/components/ui/voice-waveform";
import {
  isSpeechRecognitionSupported,
  speakText,
  startSpeechRecognition,
  type SpeechRecognitionInstance,
} from "@/lib/speech";
import { generateRecastFeedback, type RecastFeedback } from "@/lib/ai-feedback";
import { useAppStore } from "@/store/use-app-store";

interface SpeakingModalProps {
  open: boolean;
  onClose: () => void;
  titleTa: string;
  titleEn: string;
  promptTa: string;
  promptEn: string;
  sampleAnswer: string;
  contextSlug?: string;
}

export function SpeakingModal({
  open,
  onClose,
  titleTa,
  titleEn,
  promptTa,
  promptEn,
  sampleAnswer,
  contextSlug,
}: SpeakingModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const language = useAppStore((s) => s.language);
  const slowSpeech = useAppStore((s) => s.slowSpeech);
  const mistakeCounts = useAppStore((s) => s.mistakeCounts);
  const recordFeedback = useAppStore((s) => s.recordFeedback);

  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [feedback, setFeedback] = useState<RecastFeedback | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [micSupported, setMicSupported] = useState(true);

  useEffect(() => {
    setMicSupported(isSpeechRecognitionSupported());
  }, []);

  // Open/close native <dialog> via showModal() / close()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setFeedback(null);
      setTranscript("");
      setInterimText("");
      setStatusMessage("");
      dialog.showModal();
    } else if (!open && dialog.open) {
      recognitionRef.current?.abort();
      setListening(false);
      dialog.close();
    }
  }, [open]);

  // Native <dialog> close + light dismiss fallback where closedby is unsupported
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      recognitionRef.current?.abort();
      setListening(false);
      dialog.returnValue = "";
      onClose();
    };

    dialog.addEventListener("close", handleClose);

    // Light dismiss fallback for browsers lacking HTMLDialogElement.prototype.closedBy
    let cleanupFallback: (() => void) | undefined;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        );
      };
      let pressedOutside = false;
      const onDown = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e)) dialog.close();
      };
      dialog.addEventListener("pointerdown", onDown);
      dialog.addEventListener("pointerup", onUp);
      cleanupFallback = () => {
        dialog.removeEventListener("pointerdown", onDown);
        dialog.removeEventListener("pointerup", onUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      cleanupFallback?.();
    };
  }, [onClose]);

  const handleToggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    setFeedback(null);
    setInterimText("");
    setStatusMessage(
      language === "ta"
        ? "கேட்கிறேன்… தெளிவாகப் பேசுங்கள்"
        : "Listening… speak clearly now"
    );
    setListening(true);

    const instance = startSpeechRecognition({
      onInterim: (text) => setInterimText(text),
      onResult: (finalText) => {
        setTranscript(finalText);
        setInterimText("");
        setListening(false);
        setStatusMessage("");
        void analyzeTranscript(finalText);
      },
      onError: (code) => {
        setListening(false);
        if (code === "unsupported") {
          setMicSupported(false);
          setStatusMessage(
            language === "ta"
              ? "இந்த உலாவியில் மைக் ஆதரவு இல்லை. கீழே தட்டச்சு செய்யுங்கள்."
              : "Microphone is not supported in this browser. Please type below."
          );
        } else if (code === "no-speech") {
          setStatusMessage(
            language === "ta"
              ? "எதுவும் கேட்கவில்லை. மீண்டும் மைக்கைத் தட்டவும்."
              : "I didn’t hear anything. Tap the mic to try again."
          );
        } else {
          setStatusMessage(
            language === "ta"
              ? "மைக் அனுமதி கிடைக்கவில்லை — கீழே தட்டச்சு செய்யலாம்."
              : "Mic unavailable — feel free to type your sentence below."
          );
        }
      },
      onEnd: () => {
        setListening(false);
      },
    });
    recognitionRef.current = instance;
  };

  const analyzeTranscript = async (text: string) => {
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
          contextType: "lesson",
          contextSlug,
          modelAnswer: sampleAnswer,
          mistakeCounts,
        }),
      });
      if (!res.ok) throw new Error("API error");
      result = (await res.json()) as RecastFeedback;
    } catch {
      // Offline fallback — works seamlessly without network
      result = generateRecastFeedback(cleaned, {
        modelAnswer: sampleAnswer,
        mistakeCounts,
        contextType: "lesson",
      });
    }

    setFeedback(result);
    recordFeedback({
      contextType: "lesson",
      contextId: contextSlug ?? "lesson-modal",
      userTranscript: cleaned,
      recast: result.recast,
      errorCode: result.errorCode,
    });
    setSubmitting(false);
  };

  const handleReset = () => {
    setTranscript("");
    setInterimText("");
    setFeedback(null);
    setStatusMessage("");
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="speaking-modal-title"
      {...({ closedby: "any" } as Record<string, string>)}
      className="p-0 overflow-hidden"
    >
      <div className="p-5 sm:p-6 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1
              id="speaking-modal-title"
              className="text-lg font-semibold text-foreground leading-snug"
            >
              {language === "ta" ? titleTa : titleEn}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
              {language === "ta" ? promptTa : promptEn}
            </p>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label={language === "ta" ? "மூடு" : "Close speaking modal"}
            className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Visual Waveform & Mic Button */}
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-background border border-border/70 p-5">
          <VoiceWaveform active={listening} />

          <button
            type="button"
            onClick={handleToggleMic}
            autoFocus
            aria-pressed={listening}
            aria-label={
              listening
                ? language === "ta"
                  ? "பதிவை நிறுத்து"
                  : "Stop listening"
                : language === "ta"
                ? "பேசத் தொடங்கு"
                : "Start speaking"
            }
            className={`flex h-16 w-16 items-center justify-center rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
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
            className="text-xs font-medium text-muted-foreground text-center min-h-[1rem]"
          >
            {statusMessage ||
              (listening
                ? language === "ta"
                  ? "கேட்கிறேன்… பேசி முடித்ததும் தட்டவும்"
                  : "Listening… tap again when finished"
                : micSupported
                ? language === "ta"
                  ? "பேச மைக்கைத் தட்டவும்"
                  : "Tap the mic to speak"
                : language === "ta"
                ? "கீழே தட்டச்சு செய்து சரிபார்க்கலாம்"
                : "Type below to get instant feedback")}
          </p>

          {interimText && (
            <p className="text-sm italic text-muted-foreground text-center">
              “{interimText}”
            </p>
          )}
        </div>

        {/* Editable transcript / typing fallback */}
        <div className="space-y-2">
          <label
            htmlFor="speaking-transcript-input"
            className="text-xs font-medium text-muted-foreground"
          >
            {language === "ta"
              ? "உங்கள் வாக்கியம் (அல்லது தட்டச்சு செய்யவும்)"
              : "What you said (or type your sentence)"}
          </label>
          <textarea
            id="speaking-transcript-input"
            rows={2}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="e.g., Myself Bala. I am from Chennai."
            className="w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
          />
        </div>

        {/* Gentle Recast Feedback */}
        {feedback && (
          <div
            aria-live="polite"
            className="rounded-2xl border border-primary/20 bg-primary-soft/60 p-4 space-y-2.5"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-primary">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{language === "ta" ? feedback.praiseTa : feedback.praiseEn}</span>
            </div>

            {feedback.recast && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  {language === "ta"
                    ? "இன்னும் இயல்பான வழி:"
                    : "A more natural way:"}
                </p>
                <p className="text-sm font-semibold text-foreground">
                  “{feedback.recast}”
                </p>
                <button
                  type="button"
                  onClick={() => speakText(feedback.recast!, { slow: slowSpeech })}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {language === "ta" ? "கேட்டுப் பழகுங்கள்" : "Replay"}
                </button>
              </div>
            )}

            {(feedback.tipTa || feedback.tipEn) && (
              <p className="text-xs text-muted-foreground leading-relaxed">
                {language === "ta" ? feedback.tipTa : feedback.tipEn}
              </p>
            )}
          </div>
        )}

        {/* Modal Actions */}
        <div className="flex items-center gap-2.5 pt-1">
          {feedback ? (
            <>
              <Button variant="outline" className="flex-1" onClick={handleReset}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {language === "ta" ? "மீண்டும் முயல்" : "Try again"}
              </Button>
              <Button className="flex-1" onClick={() => dialogRef.current?.close()}>
                {language === "ta" ? "முடிந்தது" : "Done"}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => speakText(sampleAnswer, { slow: slowSpeech })}
                aria-label="Play sample sentence"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                {language === "ta" ? "மாதிரி" : "Sample"}
              </Button>
              <Button
                className="flex-1"
                disabled={!transcript.trim() || submitting}
                onClick={() => void analyzeTranscript(transcript)}
              >
                {submitting
                  ? language === "ta"
                    ? "பார்க்கிறேன்…"
                    : "Checking…"
                  : language === "ta"
                  ? "கருத்து கேள்"
                  : "Check sentence"}
              </Button>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
