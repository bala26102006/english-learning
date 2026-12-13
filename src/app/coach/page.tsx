"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Sparkles,
  BarChart3,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Lightbulb,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { VoiceWaveform } from "@/components/ui/voice-waveform";
import {
  COACH_MODES,
  analyzeSpeakingPatterns,
  generateCoachTurn,
  type CoachMode,
  type CoachTurnResponse,
} from "@/lib/coach-engine";
import {
  speakText,
  startSpeechRecognition,
  type SpeechController,
} from "@/lib/speech";
import { useAppStore } from "@/store/use-app-store";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  tamilText?: string;
  spokenText?: string;
  coaching?: {
    praiseTa: string;
    praiseEn: string;
    recast: string | null;
    whyTa: string;
    whyEn: string;
    patternLabel?: { ta: string; en: string };
    ragTitles?: Array<{ id: string; titleEn: string; titleTa: string }>;
    cfgRule?: { production: string; valid: boolean; structureNoteTa: string; structureNoteEn: string };
  };
  suggestedFollowUp?: string;
  timestamp: string;
}

function makeOpenerMessage(modeId: CoachMode): ChatMessage {
  const meta = COACH_MODES.find((m) => m.id === modeId) ?? COACH_MODES[0];
  return {
    id: `opener-${modeId}-${Date.now()}`,
    role: "assistant",
    content: meta.openerEn,
    tamilText: meta.openerTa,
    spokenText: meta.openerEn,
    timestamp: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

export default function CoachPage() {
  const language = useAppStore((s) => s.language);
  const slowSpeech = useAppStore((s) => s.slowSpeech);
  const voiceMode = useAppStore((s) => s.voiceMode);
  const setVoiceMode = useAppStore((s) => s.setVoiceMode);
  const mistakeCounts = useAppStore((s) => s.mistakeCounts);
  const voiceHistory = useAppStore((s) => s.voiceHistory);
  const recordFeedback = useAppStore((s) => s.recordFeedback);
  const addPracticeMinutes = useAppStore((s) => s.addPracticeMinutes);

  const [mode, setMode] = useState<CoachMode>("free");
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    makeOpenerMessage("free"),
  ]);
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [sending, setSending] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [showPatterns, setShowPatterns] = useState(false);
  const [micNote, setMicNote] = useState("");

  const recognitionRef = useRef<SpeechController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeModeMeta =
    COACH_MODES.find((m) => m.id === mode) ?? COACH_MODES[0];

  const patternInsights = useMemo(() => {
    const transcripts = voiceHistory.map((v) => v.userTranscript);
    return analyzeSpeakingPatterns(transcripts, mistakeCounts);
  }, [voiceHistory, mistakeCounts]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending, listening]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakCoachReply = (text: string) => {
    setSpeaking(true);
    speakText(text, {
      slow: slowSpeech,
      onEnd: () => setSpeaking(false),
    });
  };

  const handleSwitchMode = (nextMode: CoachMode) => {
    if (nextMode === mode) return;
    recognitionRef.current?.abort();
    setListening(false);
    setInterimText("");
    setMicNote("");
    setMode(nextMode);
    const opener = makeOpenerMessage(nextMode);
    setMessages([opener]);
    if (voiceMode) {
      speakCoachReply(opener.content);
    }
  };

  const handleResetChat = () => {
    recognitionRef.current?.abort();
    setListening(false);
    setInterimText("");
    setMicNote("");
    const opener = makeOpenerMessage(mode);
    setMessages([opener]);
  };

  const handleSendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending) return;

    recognitionRef.current?.abort();
    setListening(false);
    setInterimText("");
    setMicNote("");
    setInput("");

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setSending(true);

    let turn: CoachTurnResponse & {
      ragSources?: Array<{ id: string; titleEn: string; titleTa: string }>;
      cfgAnalysis?: {
        production: string;
        valid: boolean;
        structureNoteTa: string;
        structureNoteEn: string;
      };
    };
    try {
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          mode,
          mistakeCounts,
          history: nextHistory.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      if (!res.ok) throw new Error("Coach API error");
      turn = await res.json();
    } catch {
      turn = generateCoachTurn({
        message: text,
        mode,
        mistakeCounts,
        history: nextHistory.slice(-8).map((m) => ({
          role: m.role,
          content: m.content,
        })),
      });
    }

    const assistantMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: "assistant",
      content: turn.replyEn,
      tamilText: turn.replyTa,
      spokenText: turn.spokenText,
      coaching: {
        praiseTa: turn.feedback.praiseTa,
        praiseEn: turn.feedback.praiseEn,
        recast: turn.feedback.recast,
        whyTa: turn.whyThisContextTa,
        whyEn: turn.whyThisContextEn,
        patternLabel: turn.detectedPatternLabel,
        ragTitles: turn.ragSources,
        cfgRule: turn.cfgAnalysis,
      },
      suggestedFollowUp: turn.suggestedFollowUp,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages((prev) => [...prev, assistantMsg]);
    setSending(false);

    recordFeedback({
      contextType: "coach",
      contextId: mode,
      userTranscript: text,
      recast: turn.feedback.recast,
      errorCode: turn.feedback.errorCode,
    });
    addPracticeMinutes(1);

    if (voiceMode) {
      speakCoachReply(turn.spokenText);
    }
  };

  const handleToggleMic = () => {
    if (listening) {
      // Immediately send whatever was heard instead of waiting for browser timeout
      recognitionRef.current?.commitNow();
      setListening(false);
      return;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }
    setInterimText("");
    setMicNote(
      language === "ta"
        ? "கேட்கிறேன்… பேசி முடித்ததும் மீரா பதில் சொல்வார்."
        : "Listening… Meera will reply when you finish speaking."
    );
    setListening(true);

    recognitionRef.current = startSpeechRecognition({
      onInterim: (interim) => setInterimText(interim),
      onResult: (finalText) => {
        setListening(false);
        setInterimText("");
        void handleSendMessage(finalText);
      },
      onError: (code) => {
        setListening(false);
        setMicNote(
          code === "unsupported"
            ? language === "ta"
              ? "இந்த உலாவியில் மைக் ஆதரவு இல்லை — கீழே தட்டச்சு செய்யலாம்."
              : "Mic is unavailable in this browser — type below to chat."
            : language === "ta"
            ? "குரல் தெளிவாகக் கேட்கவில்லை. மீண்டும் தட்டவும்."
            : "Could not hear clearly — tap the mic again or type."
        );
      },
      onEnd: () => setListening(false),
    });
  };

  const latestAssistant = [...messages]
    .reverse()
    .find((m) => m.role === "assistant");

  return (
    <AppShell>
      <div className="flex flex-col min-h-[calc(100vh-9.5rem)] gap-4">
        {/* Coach Header Identity Card */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card px-4 py-3.5 shadow-[0_1px_2px_rgba(27,35,46,0.03)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary font-bold text-sm border border-primary/20">
              <span>மீ</span>
              <span
                aria-hidden="true"
                className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card ${
                  listening || speaking ? "bg-success animate-pulse" : "bg-primary"
                }`}
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-[0.98rem] font-semibold text-foreground truncate leading-tight">
                {language === "ta" ? activeModeMeta.roleTa : activeModeMeta.roleEn}
              </h1>
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {speaking
                  ? language === "ta"
                    ? "பேசுகிறார்…"
                    : "Speaking aloud…"
                  : listening
                  ? language === "ta"
                    ? "உங்களைக் கேட்கிறார்…"
                    : "Listening to you…"
                  : language === "ta"
                  ? "ஆங்கிலப் பேச்சு வழிகாட்டி · தயாராக உள்ளார்"
                  : "English guide · Ready to speak"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setVoiceMode(!voiceMode)}
              aria-pressed={voiceMode}
              aria-label={voiceMode ? "Mute coach voice" : "Enable coach voice"}
              title={voiceMode ? "Voice reply on" : "Voice reply muted"}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                voiceMode
                  ? "border-primary/30 bg-primary-soft text-primary"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              {voiceMode ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowPatterns((p) => !p)}
              aria-expanded={showPatterns}
              aria-label="Toggle speaking pattern analysis"
              className={`inline-flex items-center gap-1 h-9 rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                showPatterns
                  ? "border-primary/30 bg-primary-soft text-primary"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {language === "ta" ? "பழக்கங்கள்" : "Patterns"}
              </span>
              {showPatterns ? (
                <ChevronUp className="h-3 w-3" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3 w-3" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={handleResetChat}
              aria-label="Start fresh conversation"
              title="New conversation"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Collapsible Speaking Pattern Analysis Card */}
        <AnimatePresence initial={false}>
          {showPatterns && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <Card className="border-primary/20 bg-primary-soft/35">
                <CardContent className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-primary">
                      <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                      {language === "ta"
                        ? "உங்கள் பேச்சுப் பழக்கப் பகுப்பாய்வு"
                        : "Your speaking patterns"}
                    </div>
                    <Badge variant="outline" className="bg-card">
                      {patternInsights.totalTurns}{" "}
                      {language === "ta" ? "வாக்கியங்கள்" : "turns"} · avg{" "}
                      {patternInsights.averageWords}w
                    </Badge>
                  </div>

                  <p className="text-xs text-foreground/90 leading-relaxed tamil-text">
                    {language === "ta"
                      ? patternInsights.focusSummaryTa
                      : patternInsights.focusSummaryEn}
                  </p>

                  {patternInsights.topHabits.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      {patternInsights.topHabits.map((h) => (
                        <span
                          key={h.code}
                          className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-2.5 py-1 text-[0.72rem] font-medium text-foreground"
                        >
                          <span>{language === "ta" ? h.labelTa : h.labelEn}</span>
                          <span className="rounded-full bg-primary-soft px-1.5 py-0.2 text-[0.68rem] font-semibold text-primary tabular-nums">
                            {h.count}×
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scenario Mode Picker */}
        <div
          className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1"
          role="tablist"
          aria-label="Conversation situation"
        >
          {COACH_MODES.map((m) => {
            const active = m.id === mode;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSwitchMode(m.id)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(21,112,104,0.2)]"
                    : "border-border/80 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                }`}
              >
                {language === "ta" ? m.titleTa : m.titleEn}
              </button>
            );
          })}
        </div>

        {/* Dedicated Chat Thread */}
        <div
          className="flex-1 space-y-4 overflow-y-auto py-1 pr-0.5"
          aria-live="polite"
          aria-label="Conversation with Meera"
        >
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex flex-col gap-2 ${
                  isUser ? "items-end" : "items-start"
                }`}
              >
                {/* Inline coaching card shown above Meera's reply when present */}
                {!isUser && msg.coaching && (
                  <div className="w-full max-w-[92%] sm:max-w-[85%] rounded-2xl border border-primary/20 bg-primary-soft/45 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                        <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {language === "ta"
                            ? msg.coaching.praiseTa
                            : msg.coaching.praiseEn}
                        </span>
                      </div>
                      {msg.coaching.patternLabel && (
                        <Badge variant="outline" className="bg-card text-[0.68rem]">
                          {language === "ta"
                            ? msg.coaching.patternLabel.ta
                            : msg.coaching.patternLabel.en}
                        </Badge>
                      )}
                    </div>

                    {msg.coaching.recast && (
                      <div className="rounded-xl bg-card/90 border border-border/70 px-3 py-2 space-y-1">
                        <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
                          {language === "ta"
                            ? "இப்படிச் சொல்லுங்கள் (Natural way)"
                            : "Speak like this"}
                        </p>
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-foreground leading-snug">
                            “{msg.coaching.recast}”
                          </p>
                          <button
                            type="button"
                            onClick={() => speakCoachReply(msg.coaching!.recast!)}
                            aria-label="Replay better phrasing"
                            className="shrink-0 rounded-full p-1.5 text-primary hover:bg-primary-soft transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="flex items-start gap-2 text-xs text-foreground/80 leading-relaxed">
                      <Lightbulb
                        className="h-3.5 w-3.5 text-warning shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="tamil-text">
                        {language === "ta"
                          ? msg.coaching.whyTa
                          : msg.coaching.whyEn}
                      </span>
                    </div>

                    {(msg.coaching.cfgRule || (msg.coaching.ragTitles && msg.coaching.ragTitles.length > 0)) && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border/50">
                        {msg.coaching.cfgRule && (
                          <span
                            title={
                              language === "ta"
                                ? msg.coaching.cfgRule.structureNoteTa
                                : msg.coaching.cfgRule.structureNoteEn
                            }
                            className={`inline-flex items-center rounded-md px-2 py-0.5 text-[0.66rem] font-mono font-medium ${
                              msg.coaching.cfgRule.valid
                                ? "bg-success-soft text-success"
                                : "bg-warning-soft text-warning"
                            }`}
                          >
                            CFG: {msg.coaching.cfgRule.production}
                          </span>
                        )}
                        {msg.coaching.ragTitles?.map((src) => (
                          <span
                            key={src.id}
                            className="inline-flex items-center rounded-md bg-card border border-border/70 px-2 py-0.5 text-[0.66rem] font-medium text-muted-foreground"
                          >
                            RAG: {language === "ta" ? src.titleTa : src.titleEn}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Main Chat Bubble */}
                <div
                  className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-[0.94rem] leading-relaxed ${
                    isUser
                      ? "bg-primary text-primary-foreground rounded-br-md"
                      : "bg-card border border-border/80 text-foreground rounded-bl-md shadow-[0_1px_2px_rgba(27,35,46,0.03)]"
                  }`}
                >
                  <p>{msg.content}</p>
                  {!isUser && language === "ta" && msg.tamilText && (
                    <p className="mt-1.5 text-xs text-muted-foreground tamil-text leading-relaxed">
                      {msg.tamilText}
                    </p>
                  )}

                  <div
                    className={`mt-2 flex items-center gap-3 text-[0.7rem] ${
                      isUser ? "justify-end text-primary-foreground/75" : "justify-between text-muted-foreground"
                    }`}
                  >
                    <span>{msg.timestamp}</span>
                    {!isUser && (
                      <button
                        type="button"
                        onClick={() =>
                          speakCoachReply(msg.spokenText ?? msg.content)
                        }
                        className="inline-flex items-center gap-1 font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                      >
                        <Volume2 className="h-3 w-3" aria-hidden="true" />
                        {language === "ta" ? "கேள்" : "Speak"}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}

          {sending && (
            <div className="flex items-start">
              <div className="rounded-2xl rounded-bl-md border border-border/80 bg-card px-4 py-3 text-xs font-medium text-muted-foreground">
                {language === "ta" ? "மீரா யோசிக்கிறார்…" : "Meera is thinking…"}
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Helpful Suggested Reply Chip */}
        {!sending && latestAssistant?.suggestedFollowUp && (
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            <span className="shrink-0 text-[0.7rem] font-semibold text-muted-foreground">
              {language === "ta" ? "உதவி:" : "Try:"}
            </span>
            <button
              type="button"
              onClick={() => setInput(latestAssistant.suggestedFollowUp!)}
              className="truncate max-w-full rounded-full border border-border/80 bg-card px-3 py-1.5 text-xs text-foreground/85 hover:border-primary/40 hover:bg-primary-soft/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              “{latestAssistant.suggestedFollowUp}”
            </button>
          </div>
        )}

        {/* Voice Listening Live Strip */}
        <AnimatePresence>
          {(listening || interimText || micNote) && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="flex flex-col items-center gap-1.5 rounded-2xl border border-primary/20 bg-primary-soft/50 px-4 py-3"
            >
              {listening && <VoiceWaveform active className="h-7" />}
              <p className="text-xs font-medium text-foreground text-center">
                {interimText ? `“${interimText}”` : micNote}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Voice + Text Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSendMessage(input);
          }}
          className="flex items-end gap-2 rounded-2xl border border-border bg-card p-2 shadow-[0_4px_14px_-10px_rgba(27,35,46,0.18)]"
        >
          <button
            type="button"
            onClick={handleToggleMic}
            aria-pressed={listening}
            aria-label={listening ? "Stop recording" : "Speak to Meera"}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              listening
                ? "bg-destructive text-destructive-foreground scale-105"
                : "bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground"
            }`}
          >
            {listening ? (
              <MicOff className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Mic className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <label htmlFor="coach-chat-input" className="sr-only">
            Message Meera in English
          </label>
          <input
            id="coach-chat-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              language === "ta"
                ? "ஆங்கிலத்தில் பேசுங்கள் அல்லது தட்டச்சு செய்யுங்கள்…"
                : "Speak or type your reply in English…"
            }
            className="flex-1 h-11 bg-transparent px-2 text-sm text-foreground placeholder:text-muted-foreground/75 focus:outline-none"
          />

          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || sending}
            aria-label="Send message"
            className="h-11 w-11 shrink-0 rounded-xl"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>
      </div>
    </AppShell>
  );
}
