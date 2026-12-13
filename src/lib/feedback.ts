import { normalizeText } from "./utils";

/**
 * Single Modular Feedback & Placement Rubric File (`src/lib/feedback.ts`)
 * ------------------------------------------------------------------------
 * All AI recast logic, spaced-repetition intervals, and placement rubric
 * calculations live here so real LLM (OpenAI), Sarvam AI, or Azure Speech
 * providers can be swapped in without touching UI components.
 */

export type DbErrorType =
  | "ARTICLE"
  | "TENSE"
  | "PREPOSITION"
  | "PLURAL"
  | "WORD_ORDER"
  | "PRONUNCIATION"
  | "OTHER";

export type DbLevel = "BEGINNER" | "INTERMEDIATE" | "PRO" | "FLUENCY";

export interface DetectedIssue {
  errorType: DbErrorType;
  priority: number; // lower = more important
  originalText: string;
  correctedText: string;
  explanationTamil: string;
  explanationEnglish: string;
}

export interface AttemptAnalysis {
  primaryIssue: DetectedIssue | null;
  silentIssues: DetectedIssue[];
  recastMessage: string;
  explanationTamil: string;
  scores: {
    grammarScore: number;
    fluencyScore: number;
    pronunciationScore: number;
    vocabularyScore: number;
    overallScore: number;
  };
}

export function getNextSpacedReviewDate(occurrenceCount: number): Date {
  // Simple spaced repetition schedule: 1, 3, 7, 14 days
  const days =
    occurrenceCount <= 1
      ? 1
      : occurrenceCount === 2
      ? 3
      : occurrenceCount === 3
      ? 7
      : 14;
  return new Date(Date.now() + days * 86_400_000);
}

interface RuleDef {
  errorType: DbErrorType;
  priority: number;
  pattern: RegExp;
  replace: (match: string, ...groups: string[]) => string;
  explanationTamil: string;
  explanationEnglish: string;
}

const FEEDBACK_RULES: RuleDef[] = [
  {
    errorType: "WORD_ORDER",
    priority: 1,
    pattern: /\bmyself\s+([a-z]+)/i,
    replace: (_m, name) =>
      `My name is ${name.charAt(0).toUpperCase() + name.slice(1)}`,
    explanationTamil:
      "தமிழில் நேராக 'Myself [பெயர்]' என்று சொல்லாமல் 'My name is [பெயர்]' அல்லது 'I am [பெயர்]' என்று சொல்லுங்கள்.",
    explanationEnglish:
      "Use 'My name is [Name]' or 'I am [Name]' instead of 'Myself [Name]'.",
  },
  {
    errorType: "OTHER",
    priority: 2,
    pattern: /^(give|show|tell|send)\s+me\b/i,
    replace: (_m, verb) => `Could you please ${verb.toLowerCase()} me`,
    explanationTamil:
      "மரியாதையாகக் கேட்க வாக்கியத்தை 'Could you please…' என்று தொடங்குங்கள்.",
    explanationEnglish: "Soften bare requests with 'Could you please…'.",
  },
  {
    errorType: "OTHER",
    priority: 2,
    pattern: /\bi\s+want\b/i,
    replace: () => "I would like",
    explanationTamil:
      "'I want' சற்று நேரடியாகத் தோன்றும்; 'I would like' மென்மையானது.",
    explanationEnglish: "'I would like' sounds warmer and more polite than 'I want'.",
  },
  {
    errorType: "TENSE",
    priority: 3,
    pattern: /\b(go|buy|come|see|eat)\b(?=[^.]*\byesterday)/i,
    replace: (match) => {
      const map: Record<string, string> = {
        go: "went",
        buy: "bought",
        come: "came",
        see: "saw",
        eat: "ate",
      };
      return map[match.toLowerCase()] ?? match;
    },
    explanationTamil:
      "'yesterday' வந்தால் வினையை இறந்த காலத்தில் (went, bought, saw) கூறுங்கள்.",
    explanationEnglish: "With 'yesterday', shift the verb to past tense.",
  },
  {
    errorType: "ARTICLE",
    priority: 4,
    pattern:
      /\b(need|want|have|buy|bought|like)\s+(pen|book|ticket|room|shirt|table|cup|job|doctor)\b/i,
    replace: (_m, verb, noun) => `${verb} a ${noun}`,
    explanationTamil:
      "தமிழில் a/an/the இல்லை. ஒரு பொருளுக்கு முன் 'a' சேர்க்கவும்.",
    explanationEnglish: "Add 'a' before singular countable nouns.",
  },
  {
    errorType: "PLURAL",
    priority: 5,
    pattern: /\b(two|three|four|five|many)\s+(book|pen|shirt|friend|hour|year|day)\b/i,
    replace: (_m, num, noun) => `${num} ${noun}s`,
    explanationTamil:
      "ஒன்றுக்கு மேற்பட்ட பொருள்களுக்குப் பெயர்ச்சொல்லின் முடிவில் 's' சேர்க்கவும்.",
    explanationEnglish: "Add '-s' for plural nouns after numbers or 'many'.",
  },
  {
    errorType: "PREPOSITION",
    priority: 6,
    pattern: /\bwaiting\s+since\s+two\s+hours\b/i,
    replace: () => "waiting for two hours",
    explanationTamil:
      "கால அளவைக் குறிப்பிட 'since' அல்ல, 'for' பயன்படுத்தவும்.",
    explanationEnglish: "Use 'for' with a duration of time.",
  },
  {
    errorType: "TENSE",
    priority: 7,
    pattern: /\b(he|she|it)\s+(go|have|want|need|work|live)\b/i,
    replace: (_m, p, v) => {
      const lower = v.toLowerCase();
      return `${p} ${lower === "go" ? "goes" : lower === "have" ? "has" : `${lower}s`}`;
    },
    explanationTamil:
      "he/she/it உடன் நிகழ்கால வினையில் 's' சேர்க்க வேண்டும்.",
    explanationEnglish: "Add '-s' to present verbs after he, she, or it.",
  },
];

/**
 * Analyzes a learner's spoken/typed sentence.
 * Flags ONLY the most important issue in the UI recast; returns any other
 * issues in `silentIssues` so the backend stores them for spaced repetition.
 */
export function analyzeAttempt(
  transcript: string,
  modelAnswer?: string
): AttemptAnalysis {
  const cleaned = transcript.trim();
  const wordCount = cleaned.split(/\s+/).filter(Boolean).length;

  const detected: DetectedIssue[] = [];
  for (const rule of FEEDBACK_RULES) {
    if (rule.pattern.test(cleaned)) {
      detected.push({
        errorType: rule.errorType,
        priority: rule.priority,
        originalText: cleaned,
        correctedText: cleaned.replace(rule.pattern, rule.replace as never),
        explanationTamil: rule.explanationTamil,
        explanationEnglish: rule.explanationEnglish,
      });
    }
  }

  detected.sort((a, b) => a.priority - b.priority);

  const primaryIssue = detected[0] ?? null;
  const silentIssues = detected.slice(1);

  let recastMessage: string;
  let explanationTamil: string;

  if (wordCount < 3) {
    const fallback = modelAnswer ?? "Could you please help me with this?";
    recastMessage = `Good. A more natural way: '${fallback}'. Now try it.`;
    explanationTamil =
      "இன்னும் முழு வாக்கியமாகச் சொன்னால் கேட்பவர்களுக்கு எளிதில் புரியும்.";
  } else if (primaryIssue) {
    recastMessage = `Good. A more natural way: '${primaryIssue.correctedText}'. Now try it.`;
    explanationTamil = primaryIssue.explanationTamil;
  } else {
    recastMessage = modelAnswer
      ? `Good. That sounded clear! Another natural way: '${modelAnswer}'.`
      : "Good. That sounded very natural and clear!";
    explanationTamil =
      "அருமை! இதே தன்னம்பிக்கையுடன் அடுத்த சூழ்நிலையைப் பேசிப் பழகுங்கள்.";
  }

  // Deterministic scoring (replaced by Azure Speech / OpenAI when keys exist)
  const penalty = Math.min(35, detected.length * 10);
  const grammarScore = Math.max(45, 95 - penalty);
  const fluencyScore = Math.min(95, Math.max(50, 58 + wordCount * 4));
  const pronunciationScore = Math.min(94, Math.max(60, 76 + (wordCount >= 4 ? 10 : 0)));
  const vocabularyScore = Math.min(96, Math.max(55, 65 + new Set(normalizeText(cleaned).split(" ")).size * 3));
  const overallScore = Math.round(
    grammarScore * 0.35 +
      fluencyScore * 0.25 +
      pronunciationScore * 0.2 +
      vocabularyScore * 0.2
  );

  return {
    primaryIssue,
    silentIssues,
    recastMessage,
    explanationTamil,
    scores: {
      grammarScore,
      fluencyScore,
      pronunciationScore,
      vocabularyScore,
      overallScore,
    },
  };
}

/**
 * HARD-CODED PLACEMENT RUBRIC
 * ---------------------------
 * Each question scored 0..1.
 * Weights:
 *   - grammar: 30%
 *   - vocabulary: 20%
 *   - translation: 25%
 *   - listening/speaking: 25%
 * Thresholds:
 *   - score < 40 -> BEGINNER
 *   - 40–69      -> INTERMEDIATE
 *   - 70–89      -> PRO
 *   - >= 90 AND passed >= 4/5 critical-situation questions -> FLUENCY
 */
export interface RubricInput {
  grammarRatio: number; // 0..1
  vocabularyRatio: number; // 0..1
  translationRatio: number; // 0..1
  speakingRatio: number; // 0..1
  criticalPassedCount: number; // 0..5
}

export interface RubricOutput {
  score: number; // 0..100
  assignedLevel: DbLevel;
  rationaleTa: string;
  rationaleEn: string;
}

export function evaluatePlacementRubric(input: RubricInput): RubricOutput {
  const score = Math.round(
    (input.grammarRatio * 0.3 +
      input.vocabularyRatio * 0.2 +
      input.translationRatio * 0.25 +
      input.speakingRatio * 0.25) *
      100
  );

  if (score < 40) {
    return {
      score,
      assignedLevel: "BEGINNER",
      rationaleTa:
        "நீங்கள் அடிப்படை வாக்கியங்களை உருவாக்கும் நிலையில் உள்ளீர்கள். அன்றாட அறிமுகங்கள் மற்றும் எளிய உரையாடல்களில் இருந்து தொடங்குவோம்.",
      rationaleEn:
        "Score below 40 — we will start gently with core sentences and everyday introductions.",
    };
  }
  if (score <= 69) {
    return {
      score,
      assignedLevel: "INTERMEDIATE",
      rationaleTa:
        "உங்களுக்கு நல்ல அடிப்படை உள்ளது (40–69). மரியாதையான கோரிக்கைகள் மற்றும் நிஜ சூழ்நிலை உரையாடல்களைப் பழகுவோம்.",
      rationaleEn:
        "Score 40–69 — you know the basics; next we build polite phrasing and real-life fluency.",
    };
  }
  if (score >= 90 && input.criticalPassedCount >= 4) {
    return {
      score,
      assignedLevel: "FLUENCY",
      rationaleTa:
        "அற்புதமான மதிப்பெண் (90+) மற்றும் நிஜ சூழ்நிலைகளிலும் 4/5 தேர்ச்சி! சரளப் பாதை உங்களுக்காகத் தயாராக உள்ளது.",
      rationaleEn:
        "Score 90+ with 4/5+ critical situations passed — welcome to the Fluency-Track!",
    };
  }
  return {
    score,
    assignedLevel: "PRO",
    rationaleTa:
      "சிறப்பான ஆங்கிலத் திறன் (70–89). நேர்காணல், அலுவலக உரையாடல்கள் மற்றும் தொனித் துல்லியத்தில் கவனம் செலுத்துவோம்.",
    rationaleEn:
      "Score 70–89 (or under 4/5 critical situations) — Pro level sharpens workplace and formal speech.",
  };
}
