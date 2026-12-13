"use client";

/**
 * Web Speech API utilities tailored for Tamil-accented English (en-IN).
 * Falls back gracefully when a browser lacks speech recognition or TTS.
 */

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

export interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function speakText(
  text: string,
  options?: { slow?: boolean; onEnd?: () => void }
): void {
  if (!isSpeechSynthesisSupported()) {
    options?.onEnd?.();
    return;
  }
  try {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";
    utterance.rate = options?.slow ? 0.78 : 0.98;
    utterance.pitch = 1;
    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        options?.onEnd?.();
      }
    };
    utterance.onend = finish;
    utterance.onerror = finish;
    window.speechSynthesis.speak(utterance);
    if (options?.onEnd) {
      setTimeout(finish, Math.max(2000, text.length * 80 + 1500));
    }
  } catch {
    options?.onEnd?.();
  }
}

export interface SpeechController extends SpeechRecognitionInstance {
  /** Immediately submits the latest interim transcript and stops listening. */
  commitNow: () => void;
}

export function startSpeechRecognition(callbacks: {
  onInterim?: (text: string) => void;
  onResult: (transcript: string, confidence: number) => void;
  onError?: (code: string) => void;
  onEnd?: () => void;
  lang?: string;
  /** Auto-finalize after this many ms of silence following interim speech (default 1100ms). */
  silenceMs?: number;
}): SpeechController | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    callbacks.onError?.("unsupported");
    return null;
  }

  const recognition = new Ctor() as SpeechController;
  recognition.lang = callbacks.lang ?? "en-IN";
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.continuous = false;

  const silenceMs = callbacks.silenceMs ?? 1100;
  let finalSent = false;
  let latestInterim = "";
  let latestConfidence = 0.85;
  let silenceTimer: ReturnType<typeof setTimeout> | null = null;

  const clearTimer = () => {
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
  };

  const commitText = (text: string, confidence: number) => {
    const cleaned = text.trim();
    if (finalSent || !cleaned) return;
    finalSent = true;
    clearTimer();
    try {
      recognition.stop();
    } catch {
      // ignore if already stopped
    }
    callbacks.onResult(cleaned, confidence);
  };

  recognition.commitNow = () => {
    if (!finalSent && latestInterim.trim()) {
      commitText(latestInterim, latestConfidence);
    } else {
      clearTimer();
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    }
  };

  recognition.onresult = (event) => {
    let interim = "";
    for (let i = 0; i < event.results.length; i++) {
      const result = event.results[i];
      const text = result[0]?.transcript ?? "";
      const conf = result[0]?.confidence ?? 0.85;
      if (result.isFinal) {
        commitText(text, conf);
        return;
      }
      interim += text;
      latestConfidence = conf;
    }
    if (!finalSent && interim.trim()) {
      latestInterim = interim.trim();
      callbacks.onInterim?.(latestInterim);
      // Commit promptly after short pause instead of waiting 3–5s for browser isFinal
      clearTimer();
      silenceTimer = setTimeout(() => {
        commitText(latestInterim, latestConfidence);
      }, silenceMs);
    }
  };

  recognition.onerror = (event) => {
    clearTimer();
    if (finalSent) return;
    callbacks.onError?.(event.error || "unknown");
  };

  recognition.onend = () => {
    clearTimer();
    if (!finalSent && latestInterim.trim()) {
      commitText(latestInterim, latestConfidence);
    }
    callbacks.onEnd?.();
  };

  try {
    recognition.start();
    return recognition;
  } catch {
    clearTimer();
    callbacks.onError?.("start-failed");
    return null;
  }
}
