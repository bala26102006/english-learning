"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { LevelId, todayISO } from "@/lib/utils";
import type { PlacementScoreOutput } from "@/lib/ai-feedback";

export interface PlacementSummary extends PlacementScoreOutput {
  grammarScore: number;
  vocabScore: number;
  writingScore: number;
  speakingScore: number;
  situationScore: number;
  completedAt: string;
}

export interface VoiceAttempt {
  id: string;
  contextType: "lesson" | "scenario" | "coach";
  contextId: string;
  userTranscript: string;
  recast: string | null;
  errorCode: string | null;
  createdAt: string;
}

interface AppState {
  language: "ta" | "en";
  fontSize: "sm" | "md" | "lg";
  slowSpeech: boolean;
  voiceMode: boolean;

  level: LevelId | null;
  goal: string | null;
  streak: number;
  totalMinutes: number;
  todayMinutes: number;
  dailyGoalMinutes: number;
  lastActiveDate: string | null;
  confidenceScore: number;

  completedLessons: string[];
  completedScenarios: string[];
  mistakeCounts: Record<string, number>;
  placementResult: PlacementSummary | null;
  voiceHistory: VoiceAttempt[];

  // Actions
  setLanguage: (lang: "ta" | "en") => void;
  toggleLanguage: () => void;
  setFontSize: (size: "sm" | "md" | "lg") => void;
  setSlowSpeech: (slow: boolean) => void;
  setVoiceMode: (enabled: boolean) => void;
  setGoal: (goal: string) => void;
  setPlacementResult: (result: PlacementSummary) => void;
  completeLesson: (slug: string, minutes?: number) => void;
  completeScenario: (slug: string, minutes?: number) => void;
  recordFeedback: (attempt: Omit<VoiceAttempt, "id" | "createdAt">) => void;
  addPracticeMinutes: (minutes: number) => void;
  resetProgress: () => void;
}

const initialState = {
  language: "ta" as const,
  fontSize: "md" as const,
  slowSpeech: false,
  voiceMode: true,
  level: null as LevelId | null,
  goal: null as string | null,
  streak: 3,
  totalMinutes: 24,
  todayMinutes: 4,
  dailyGoalMinutes: 10,
  lastActiveDate: todayISO(),
  confidenceScore: 64,
  completedLessons: [] as string[],
  completedScenarios: [] as string[],
  mistakeCounts: {} as Record<string, number>,
  placementResult: null as PlacementSummary | null,
  voiceHistory: [] as VoiceAttempt[],
};

function computeUpdatedStreak(
  lastActiveDate: string | null,
  currentStreak: number
): { streak: number; todayMinutesReset: boolean } {
  const today = todayISO();
  if (lastActiveDate === today) {
    return { streak: Math.max(1, currentStreak), todayMinutesReset: false };
  }
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  if (lastActiveDate === yesterday) {
    return { streak: currentStreak + 1, todayMinutesReset: true };
  }
  return { streak: 1, todayMinutesReset: true };
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialState,

      setLanguage: (language) => set({ language }),
      toggleLanguage: () =>
        set((state) => ({ language: state.language === "ta" ? "en" : "ta" })),
      setFontSize: (fontSize) => set({ fontSize }),
      setSlowSpeech: (slowSpeech) => set({ slowSpeech }),
      setVoiceMode: (voiceMode) => set({ voiceMode }),
      setGoal: (goal) => set({ goal }),

      setPlacementResult: (result) =>
        set({
          placementResult: result,
          level: result.level,
          confidenceScore: Math.max(40, Math.min(95, result.overallScore)),
        }),

      addPracticeMinutes: (minutes) => {
        const state = get();
        const { streak, todayMinutesReset } = computeUpdatedStreak(
          state.lastActiveDate,
          state.streak
        );
        set({
          streak,
          lastActiveDate: todayISO(),
          todayMinutes: (todayMinutesReset ? 0 : state.todayMinutes) + minutes,
          totalMinutes: state.totalMinutes + minutes,
        });
      },

      completeLesson: (slug, minutes = 4) => {
        const state = get();
        const { streak, todayMinutesReset } = computeUpdatedStreak(
          state.lastActiveDate,
          state.streak
        );
        const alreadyDone = state.completedLessons.includes(slug);
        set({
          completedLessons: alreadyDone
            ? state.completedLessons
            : [...state.completedLessons, slug],
          streak,
          lastActiveDate: todayISO(),
          todayMinutes: (todayMinutesReset ? 0 : state.todayMinutes) + minutes,
          totalMinutes: state.totalMinutes + minutes,
          confidenceScore: Math.min(99, state.confidenceScore + (alreadyDone ? 1 : 4)),
        });
      },

      completeScenario: (slug, minutes = 3) => {
        const state = get();
        const { streak, todayMinutesReset } = computeUpdatedStreak(
          state.lastActiveDate,
          state.streak
        );
        const alreadyDone = state.completedScenarios.includes(slug);
        set({
          completedScenarios: alreadyDone
            ? state.completedScenarios
            : [...state.completedScenarios, slug],
          streak,
          lastActiveDate: todayISO(),
          todayMinutes: (todayMinutesReset ? 0 : state.todayMinutes) + minutes,
          totalMinutes: state.totalMinutes + minutes,
          confidenceScore: Math.min(99, state.confidenceScore + (alreadyDone ? 1 : 5)),
        });
      },

      recordFeedback: (attempt) =>
        set((state) => {
          const mistakeCounts = { ...state.mistakeCounts };
          if (attempt.errorCode) {
            mistakeCounts[attempt.errorCode] =
              (mistakeCounts[attempt.errorCode] ?? 0) + 1;
          }
          const entry: VoiceAttempt = {
            ...attempt,
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            createdAt: new Date().toISOString(),
          };
          return {
            mistakeCounts,
            voiceHistory: [entry, ...state.voiceHistory].slice(0, 20),
          };
        }),

      resetProgress: () => set({ ...initialState, lastActiveDate: todayISO() }),
    }),
    {
      name: "pesalam-offline-store-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        language: state.language,
        fontSize: state.fontSize,
        slowSpeech: state.slowSpeech,
        voiceMode: state.voiceMode,
        level: state.level,
        goal: state.goal,
        streak: state.streak,
        totalMinutes: state.totalMinutes,
        todayMinutes: state.todayMinutes,
        dailyGoalMinutes: state.dailyGoalMinutes,
        lastActiveDate: state.lastActiveDate,
        confidenceScore: state.confidenceScore,
        completedLessons: state.completedLessons,
        completedScenarios: state.completedScenarios,
        mistakeCounts: state.mistakeCounts,
        placementResult: state.placementResult,
        voiceHistory: state.voiceHistory,
      }),
    }
  )
);
