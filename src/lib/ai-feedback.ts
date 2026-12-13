import { LevelId, normalizeText } from "./utils";

/**
 * Modular AI Feedback & Scoring Service
 * -------------------------------------
 * Currently uses deterministic Tamil-aware recast rules and keyword scoring.
 * To connect a real LLM API later (e.g., Gemini or OpenAI):
 *   1. Check for process.env.GEMINI_API_KEY / process.env.OPENAI_API_KEY
 *   2. Replace the body of `generateRecastFeedback()` with a structured JSON call
 *   3. Keep this exact return shape (`RecastFeedback`) so the UI needs zero changes.
 */

export interface RecastFeedback {
  praiseTa: string;
  praiseEn: string;
  recast: string | null;
  errorCode: string | null;
  tipTa: string | null;
  tipEn: string | null;
  modelAnswer?: string;
  naturalnessScore: number; // 0..100
  improved: boolean;
}

interface RecastRule {
  code: string;
  pattern: RegExp;
  replace: (match: string, ...groups: string[]) => string;
  tipTa: string;
  tipEn: string;
}

const RECAST_RULES: RecastRule[] = [
  {
    code: "SELF_INTRO_MYSELF",
    pattern: /\bmyself\s+([a-z]+)/i,
    replace: (_m, name) => `My name is ${name.charAt(0).toUpperCase() + name.slice(1)}`,
    tipTa: "தமிழிலிருந்து நேராக “Myself Bala” என்று சொல்லாமல், “My name is Bala” அல்லது “I am Bala” என்று சொல்லுங்கள்.",
    tipEn: "Instead of “Myself [Name]”, the natural English form is “My name is [Name]” or “I am [Name]”.",
  },
  {
    code: "POLITE_REQUEST",
    pattern: /^(give|show|tell|send)\s+me\b/i,
    replace: (_m, verb) => `Could you please ${verb.toLowerCase()} me`,
    tipTa: "மரியாதையாகக் கேட்க வாக்கியத்தை “Could you please…” என்று தொடங்குங்கள்.",
    tipEn: "Start requests with “Could you please…” to sound polite and warm.",
  },
  {
    code: "SOFT_WANT",
    pattern: /\bi\s+want\b/i,
    replace: () => "I would like",
    tipTa: "“I want” சற்று கடுமையாகத் தோன்றலாம். “I would like” மென்மையாகவும் மரியாதையாகவும் இருக்கும்.",
    tipEn: "“I want” can sound blunt. “I would like” is softer and more polite.",
  },
  {
    code: "ARTICLE_MISSING",
    pattern: /\b(need|want|have|buy|bought|like)\s+(pen|book|ticket|room|shirt|table|cup|job|doctor)\b/i,
    replace: (_m, verb, noun) => `${verb} a ${noun}`,
    tipTa: "தமிழில் a/an/the இல்லை. ஒரு பொருளைக் குறிப்பிட “a” சேர்க்கவும்.",
    tipEn: "Tamil has no articles. Add “a” before a singular countable noun.",
  },
  {
    code: "SUBJECT_VERB",
    pattern: /\b(he|she|it)\s+(go|have|want|need|work|live|come)\b/i,
    replace: (_m, pronoun, verb) => {
      const lower = verb.toLowerCase();
      const fixed =
        lower === "go" ? "goes" : lower === "have" ? "has" : `${lower}s`;
      return `${pronoun} ${fixed}`;
    },
    tipTa: "he/she/it உடன் நிகழ்கால வினைச்சொல்லில் “s” சேர்க்க வேண்டும்.",
    tipEn: "With he/she/it in the present tense, add “s” to the verb.",
  },
  {
    code: "PAST_TENSE",
    pattern: /\b(go|buy|come|see|eat|talk)\b(?=[^.]*\byesterday)/i,
    replace: (match) => {
      const map: Record<string, string> = {
        go: "went",
        buy: "bought",
        come: "came",
        see: "saw",
        eat: "ate",
        talk: "talked",
      };
      return map[match.toLowerCase()] ?? match;
    },
    tipTa: "“yesterday” வந்தால் வினையை இறந்த காலத்தில் (went, bought, saw) சொல்லுங்கள்.",
    tipEn: "With “yesterday”, use the past tense form of the verb (e.g., went, bought, saw).",
  },
  {
    code: "NO_AM_VERB",
    pattern: /^i\s+([A-Z][a-z]+)\s+from\s+/i,
    replace: (m) => m.replace(/^i\s+/i, "I am "),
    tipTa: "தமிழில் “நான் சென்னை” என்போம்; ஆங்கிலத்தில் “I am from Chennai” என்று “am” சேர்க்கவும்.",
    tipEn: "Tamil skips the linking verb, but English needs “am” (e.g., “I am from Chennai”).",
  },
];

export function generateRecastFeedback(
  transcript: string,
  options?: {
    modelAnswer?: string;
    previousErrorCode?: string | null;
    mistakeCounts?: Record<string, number>;
    contextType?: "lesson" | "scenario";
  }
): RecastFeedback {
  const cleaned = transcript.trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  const modelAnswer = options?.modelAnswer;

  if (words.length === 0) {
    return {
      praiseTa: "பரவாயில்லை — தயங்காமல் மீண்டும் முயலுங்கள்.",
      praiseEn: "No worries — take your time and try again.",
      recast: modelAnswer ?? null,
      errorCode: "EMPTY",
      tipTa: "மைக்கைத் தட்டி ஒரு சிறிய வாக்கியத்தைச் சொல்லுங்கள்.",
      tipEn: "Tap the mic and say a short sentence.",
      modelAnswer,
      naturalnessScore: 0,
      improved: false,
    };
  }

  if (/[\u0B80-\u0BFF]/.test(cleaned)) {
    return {
      praiseTa: "நல்லது — உங்கள் கருத்து தெளிவாகப் புரிகிறது.",
      praiseEn: "Good — your meaning is clear.",
      recast: modelAnswer ?? "Could you help me with this, please?",
      errorCode: "CODE_SWITCH",
      tipTa: "தமிழ் சொற்கள் கலந்து வருவது இயல்பானது. கீழே உள்ள ஆங்கில வடிவத்தை ஒருமுறை சொல்லிப் பாருங்கள்.",
      tipEn: "Mixing Tamil words is completely normal while learning. Try saying the English version below.",
      modelAnswer,
      naturalnessScore: 52,
      improved: options?.previousErrorCode === "CODE_SWITCH" ? false : Boolean(options?.previousErrorCode),
    };
  }

  if (words.length < 3) {
    return {
      praiseTa: "நல்ல தொடக்கம்!",
      praiseEn: "Nice start!",
      recast: modelAnswer ?? null,
      errorCode: "TOO_SHORT",
      tipTa: "இதை முழு வாக்கியமாகச் சொன்னால் இன்னும் இயல்பாக இருக்கும்.",
      tipEn: "Try turning this into a complete sentence so it sounds natural.",
      modelAnswer,
      naturalnessScore: 58,
      improved: Boolean(options?.previousErrorCode && options.previousErrorCode !== "TOO_SHORT"),
    };
  }

  // Prioritize rules matching the learner's recurring mistakes
  const matches = RECAST_RULES.filter((rule) => rule.pattern.test(cleaned)).sort(
    (a, b) =>
      (options?.mistakeCounts?.[b.code] ?? 0) -
      (options?.mistakeCounts?.[a.code] ?? 0)
  );

  if (matches.length > 0) {
    const rule = matches[0];
    let recast = cleaned.replace(rule.pattern, rule.replace as never);
    // Ensure polite intro example polish when relevant
    if (options?.contextType === "lesson" && rule.code === "SELF_INTRO_MYSELF") {
      recast = `${recast.replace(/\.$/, "")}. Nice to meet you.`;
    }
    return {
      praiseTa: "நல்லது — உங்கள் செய்தி தெளிவாகப் புரிகிறது.",
      praiseEn: "Good — your message is clear.",
      recast,
      errorCode: rule.code,
      tipTa: rule.tipTa,
      tipEn: rule.tipEn,
      modelAnswer,
      naturalnessScore: 74,
      improved: Boolean(options?.previousErrorCode && options.previousErrorCode !== rule.code),
    };
  }

  // Keyword overlap bonus if a model answer is supplied
  let score = 88;
  if (modelAnswer) {
    const modelWords = new Set(normalizeText(modelAnswer).split(" ").filter((w) => w.length > 2));
    const userWords = normalizeText(cleaned).split(" ");
    if (modelWords.size > 0) {
      const hits = userWords.filter((w) => modelWords.has(w)).length;
      const ratio = Math.min(1, hits / Math.max(1, modelWords.size));
      score = Math.round(78 + ratio * 20);
    }
  }

  return {
    praiseTa: "அருமை! மிகவும் இயல்பாகப் பேசினீர்கள்.",
    praiseEn: "Great! That sounded very natural.",
    recast: score < 86 && modelAnswer ? modelAnswer : null,
    errorCode: null,
    tipTa:
      score < 86 && modelAnswer
        ? "இன்னொரு இயல்பான வழி கீழே உள்ளது. அதையும் ஒருமுறை சொல்லிப் பாருங்கள்."
        : "இதே தன்னம்பிக்கையுடன் அடுத்த சூழ்நிலையை முயலுங்கள்.",
    tipEn:
      score < 86 && modelAnswer
        ? "Here is another natural way to phrase it. Try repeating it once."
        : "Keep this confidence going into the next scenario.",
    modelAnswer,
    naturalnessScore: score,
    improved: Boolean(options?.previousErrorCode),
  };
}

export interface PlacementScoreInput {
  grammarScore: number; // 0..100
  vocabScore: number; // 0..100
  writingScore: number; // 0..100
  speakingScore: number; // 0..100
  situationScore: number; // 0..100
}

export interface PlacementScoreOutput {
  overallScore: number;
  level: LevelId;
  rationaleTa: string;
  rationaleEn: string;
}

export function computePlacementLevel(scores: PlacementScoreInput): PlacementScoreOutput {
  const overallScore = Math.round(
    scores.grammarScore * 0.2 +
      scores.vocabScore * 0.15 +
      scores.writingScore * 0.2 +
      scores.speakingScore * 0.2 +
      scores.situationScore * 0.25
  );

  let level: LevelId = "beginner";
  let rationaleTa =
    "நீங்கள் அடிப்படை வாக்கியங்களை உருவாக்கும் நிலையில் உள்ளீர்கள். அன்றாட அறிமுகங்கள் மற்றும் எளிய உரையாடல்களில் இருந்து தொடங்குவோம்.";
  let rationaleEn =
    "You are building your core English foundations. Starting with everyday introductions and gentle speaking practice will build confidence fast.";

  if (overallScore < 40) {
    level = "beginner";
  } else if (overallScore <= 70) {
    level = "intermediate";
    rationaleTa =
      "உங்களுக்கு நல்ல அடிப்படை உள்ளது. இப்போது மரியாதையான கோரிக்கைகள், சரியான காலம் மற்றும் நிஜ சூழ்நிலை உரையாடல்களைப் பழகுவோம்.";
    rationaleEn =
      "You already have a solid foundation. Now we will focus on polite phrasing, natural grammar, and real-life conversation flow.";
  } else if (overallScore <= 88) {
    level = "pro";
    rationaleTa =
      "சிறப்பான ஆங்கிலத் திறன்! வேலை நேர்காணல், அலுவலக உரையாடல்கள் மற்றும் தெளிவான கருத்துப் பரிமாற்றத்தில் கூர்மைப்படுத்துவோம்.";
    rationaleEn =
      "Strong command of English! Your path focuses on interviews, workplace communication, and sharper phrasing under pressure.";
  } else {
    level = "fluency";
    rationaleTa =
      "மிகச்சிறந்த நிலை! சரளமான ஓட்டம், சரியான தொனி மற்றும் இயல்பான வெளிப்பாடுகளில் கவனம் செலுத்தும் சரளப் பாதை உங்களுக்காக.";
    rationaleEn =
      "Excellent result! The Fluency-Track will polish nuance, tone, and effortless spoken delivery.";
  }

  // Gentle speaking guard: if speaking is very low, keep path supportive
  if (level === "pro" && scores.speakingScore < 50) {
    level = "intermediate";
    rationaleTa =
      "உங்கள் எழுத்து மற்றும் இலக்கணத் திறன் அதிகம்; ஆனால் பேசும் பயிற்சி இன்னும் கொஞ்சம் தேவை. இடைநிலையில் நம்பிக்கையுடன் தொடங்குவோம்.";
    rationaleEn =
      "Your reading and grammar scores are strong, while spoken confidence can grow more. We will start at Intermediate with speaking-first drills.";
  }

  return { overallScore, level, rationaleTa, rationaleEn };
}

export function gradeTranslation(
  userInput: string,
  accepted: string[],
  keywordGroups: string[][]
): number {
  const norm = normalizeText(userInput);
  if (!norm) return 0;
  if (accepted.some((ans) => normalizeText(ans) === norm)) return 100;

  if (keywordGroups.length === 0) return 0;
  let matched = 0;
  for (const group of keywordGroups) {
    if (group.some((kw) => ` ${norm} `.includes(` ${normalizeText(kw)} `))) {
      matched++;
    }
  }
  const ratio = matched / keywordGroups.length;
  if (ratio >= 0.99) return 85;
  if (ratio >= 0.6) return 60;
  if (ratio >= 0.35) return 35;
  return 0;
}

export function gradeSpeakingMatch(target: string, spoken: string): number {
  const targetWords = normalizeText(target).split(" ").filter(Boolean);
  const spokenSet = new Set(normalizeText(spoken).split(" ").filter(Boolean));
  if (targetWords.length === 0 || spokenSet.size === 0) return 0;
  const matched = targetWords.filter((w) => spokenSet.has(w)).length;
  return Math.round((matched / targetWords.length) * 100);
}

export function gradeSituationResponse(
  response: string,
  keywordGroups: string[][],
  requiresPolite: boolean
): number {
  const norm = normalizeText(response);
  const wordCount = norm.split(" ").filter(Boolean).length;
  if (wordCount === 0) return 0;

  const flatKeywords = keywordGroups.flat().map(normalizeText);
  const hasKeyword =
    flatKeywords.length === 0 ||
    flatKeywords.some((kw) => norm.includes(kw));
  const isPolite = /\b(please|could|would|may i|excuse me|sorry|thank)\b/.test(norm);

  let score = 0;
  if (wordCount >= 3) score += 25;
  if (wordCount >= 6) score += 20;
  if (hasKeyword) score += 35;
  if (!requiresPolite || isPolite) score += 20;
  return Math.min(100, score);
}
