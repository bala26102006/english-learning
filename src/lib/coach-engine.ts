import { generateRecastFeedback, type RecastFeedback } from "./ai-feedback";

/**
 * Modular AI Speaking Coach Engine ("Meera")
 * ------------------------------------------
 * Acts as a patient, human-like English speaking partner & guide for Tamil speakers.
 * Currently powered by deterministic context-aware rules + conversational templates.
 * To upgrade to a real LLM (Gemini / OpenAI) later:
 *   1. Read `process.env.GEMINI_API_KEY` or `process.env.OPENAI_API_KEY`
 *   2. Send the last 6 `history` messages + `mode` + `mistakeCounts`
 *   3. Return the exact `CoachTurnResponse` JSON shape below.
 */

export type CoachMode = "free" | "interview" | "office" | "social" | "call";

export interface CoachModeMeta {
  id: CoachMode;
  titleTa: string;
  titleEn: string;
  roleEn: string;
  roleTa: string;
  contextTa: string;
  contextEn: string;
  openerEn: string;
  openerTa: string;
}

export const COACH_MODES: CoachModeMeta[] = [
  {
    id: "free",
    titleTa: "இயல்பான உரையாடல்",
    titleEn: "Everyday Chat",
    roleEn: "Meera · Speaking Partner",
    roleTa: "மீரா · உங்கள் ஆங்கிலத் துணை",
    contextTa: "தயங்காமல் எதைப் பற்றியும் பேசுங்கள். நான் உங்கள் வாக்கியத்தைச் சரிபார்த்துத் தொடர்ந்து பேசுவேன்.",
    contextEn: "Talk about your day or anything on your mind. I will reply naturally and gently refine your phrasing.",
    openerEn: "Hi! I am Meera, your English speaking partner. How has your day been so far?",
    openerTa: "வணக்கம்! நான் மீரா, உங்கள் ஆங்கிலப் பேச்சுத் துணை. உங்கள் நாள் எப்படிச் செல்கிறது?",
  },
  {
    id: "interview",
    titleTa: "வேலை நேர்காணல்",
    titleEn: "Job Interview",
    roleEn: "Meera · Hiring Manager",
    roleTa: "மீரா · நேர்காணல் அதிகாரி",
    contextTa: "நேர்காணலில் எப்படித் தன்னம்பிக்கையுடனும் தொழில்முறைத் தொனியுடனும் பேசுவது என்று பழகலாம்.",
    contextEn: "Practice confident, professional phrasing for interviews — I will explain why each wording works.",
    openerEn: "Welcome! Thanks for joining today. To start, could you tell me a little about yourself and your background?",
    openerTa: "வருக! முதலில் உங்களைப் பற்றியும் உங்கள் பணி/கல்வி அனுபவத்தைப் பற்றியும் சொல்ல முடியுமா?",
  },
  {
    id: "office",
    titleTa: "அலுவலக உரையாடல்",
    titleEn: "Office & Team",
    roleEn: "Meera · Team Lead",
    roleTa: "மீரா · குழுத் தலைவர்",
    contextTa: "அலுவலக மீட்டிங், அப்டேட் சொல்லுதல் மற்றும் சக ஊழியர்களிடம் தெளிவாகப் பேசப் பழகுவோம்.",
    contextEn: "Practice crisp daily updates, asking for help at work, and polite team communication.",
    openerEn: "Good morning! Before we start our meeting, what are you focusing on today and do you need any help?",
    openerTa: "காலை வணக்கம்! மீட்டிங்கைத் தொடங்குவதற்கு முன், இன்று நீங்கள் எதில் கவனம் செலுத்துகிறீர்கள்?",
  },
  {
    id: "social",
    titleTa: "அன்றாடச் சூழ்நிலைகள்",
    titleEn: "Daily & Café",
    roleEn: "Meera · Friendly Guide",
    roleTa: "மீரா · நட்பு வழிகாட்டி",
    contextTa: "கடை, உணவகம், பயணம் போன்ற இடங்களில் இயல்பாகவும் மரியாதையாகவும் பேசப் பழகலாம்.",
    contextEn: "Build warm, polite English for cafés, shopping, travel, and meeting new people.",
    openerEn: "Hello there! Imagine we just met at a café. What would you like to order, and what brings you here today?",
    openerTa: "வணக்கம்! நாம் ஒரு கஃபேயில் சந்தித்தோம் என்று கற்பனை செய்யுங்கள். என்ன ஆர்டர் செய்ய விரும்புகிறீர்கள்?",
  },
  {
    id: "call",
    titleTa: "முறையான அழைப்பு",
    titleEn: "Formal Call",
    roleEn: "Meera · Support Specialist",
    roleTa: "மீரா · சேவை அதிகாரி",
    contextTa: "வங்கி, வாடிக்கையாளர் சேவை மற்றும் முக்கியமான தொலைபேசி அழைப்புகளில் தெளிவாகப் பேசுவோம்.",
    contextEn: "Practice clear, calm phrasing for phone calls with banks, offices, or customer support.",
    openerEn: "Good afternoon, thank you for calling. This is Meera speaking. How may I assist you today?",
    openerTa: "மதிய வணக்கம், அழைத்ததற்கு நன்றி. நான் மீரா பேசுகிறேன். இன்று நான் உங்களுக்கு எப்படி உதவலாம்?",
  },
];

export interface CoachHistoryMessage {
  role: "user" | "assistant";
  content: string;
}

export interface CoachTurnResponse {
  replyEn: string;
  replyTa: string;
  spokenText: string; // What Meera reads aloud automatically via TTS
  feedback: RecastFeedback;
  whyThisContextTa: string;
  whyThisContextEn: string;
  suggestedFollowUp: string;
  detectedPatternLabel?: { ta: string; en: string };
}

export const ERROR_LABELS: Record<string, { ta: string; en: string; fixTa: string; fixEn: string }> = {
  SELF_INTRO_MYSELF: {
    ta: "“Myself” அறிமுகப் பழக்கம்",
    en: "Using “Myself” for intros",
    fixTa: "எப்போதும் “My name is…” அல்லது “I am…” என்று தொடங்குங்கள்.",
    fixEn: "Always open introductions with “My name is…” or “I am…”.",
  },
  SOFT_WANT: {
    ta: "“I want” நேரடிக் கோரிக்கை",
    en: "Direct “I want” phrasing",
    fixTa: "மென்மையான தொனிக்கு “I would like…” பயன்படுத்துங்கள்.",
    fixEn: "Swap “I want” for “I would like…” to sound warmer and more polite.",
  },
  POLITE_REQUEST: {
    ta: "மரியாதை வடிவம்",
    en: "Request politeness",
    fixTa: "வாக்கியத்தை “Could you please…” என்று தொடங்குங்கள்.",
    fixEn: "Start requests with “Could you please…” instead of bare verbs.",
  },
  ARTICLE_MISSING: {
    ta: "a / an / the விடுபடுதல்",
    en: "Missing articles (a/an/the)",
    fixTa: "ஒரு பொருளைக் குறிப்பிடும் முன் “a” அல்லது “an” சேர்க்கவும்.",
    fixEn: "Place “a” or “an” before singular countable nouns.",
  },
  SUBJECT_VERB: {
    ta: "எழுவாய்–வினைப் பொருத்தம்",
    en: "Subject–verb agreement",
    fixTa: "he / she / it உடன் வினையில் “s” சேர்க்கவும்.",
    fixEn: "Add “s” to present-tense verbs after he, she, or it.",
  },
  PAST_TENSE: {
    ta: "இறந்த கால வினை",
    en: "Past tense verbs",
    fixTa: "yesterday வந்தால் went, bought, saw போன்ற இறந்த காலத்தைக் கூறுங்கள்.",
    fixEn: "Use past forms (went, bought, saw) when talking about yesterday.",
  },
  NO_AM_VERB: {
    ta: "“am” இணைப்பு வினை",
    en: "Missing linking verb “am”",
    fixTa: "“I am from…” என்று எப்போதும் “am” சேர்க்கவும்.",
    fixEn: "Always include “am” after “I” when stating your city or role.",
  },
  TOO_SHORT: {
    ta: "மிகச் சுருக்கமான பதில்",
    en: "Very short replies",
    fixTa: "கூடுதல் விவரத்துடன் 1–2 முழு வாக்கியங்கள் பேச முயலுங்கள்.",
    fixEn: "Expand short replies into one complete sentence with a detail.",
  },
  CODE_SWITCH: {
    ta: "தமிழ் சொல் கலப்பு",
    en: "Tamil word mixing",
    fixTa: "தெரியாத சொல்லை ஆங்கில மாதிரியில் பார்த்துச் சொல்லிப் பழகுங்கள்.",
    fixEn: "Notice the English word in the suggestion and repeat it aloud.",
  },
};

function getContextualWhy(
  mode: CoachMode,
  errorCode: string | null
): { ta: string; en: string } {
  if (mode === "interview") {
    return errorCode
      ? {
          ta: "நேர்காணல் அதிகாரிகள் உங்கள் தெளிவான, தொழில்முறைத் தொனியைக் கவனிப்பார்கள். இந்த மாற்றம் உங்களை அதிகத் தன்னம்பிக்கையுடன் காட்டும்.",
          en: "In a job interview, hiring managers notice calm, standard phrasing. This adjustment immediately makes your introduction sound more confident and professional.",
        }
      : {
          ta: "நேர்காணலில் இந்தத் தெளிவான தொனி மிகவும் பொருத்தமானது. அடுத்த கேள்விக்கு இதே நம்பிக்கையுடன் ஒரு உதாரணத்தையும் சேருங்கள்.",
          en: "This tone fits a job interview really well. For your next answer, try adding one brief real example.",
        };
  }
  if (mode === "office") {
    return errorCode
      ? {
          ta: "அலுவலக உரையாடலில் குறுகிய, தெளிவான மற்றும் மரியாதையான வாக்கியங்கள் நேரத்தை மிச்சப்படுத்தும்.",
          en: "At work, clear and polite phrasing helps teammates understand your update or request immediately.",
        }
      : {
          ta: "அலுவலக மீட்டிங்கிற்கு ஏற்ற தெளிவான நடை! சக ஊழியர்களும் உங்கள் கருத்தை எளிதாகப் புரிந்துகொள்வார்கள்.",
          en: "Great workplace tone — concise, respectful, and easy for colleagues to follow.",
        };
  }
  if (mode === "call") {
    return errorCode
      ? {
          ta: "தொலைபேசியில் முகபாவம் தெரியாது; அதனால் “Could you please…” போன்ற மென்மையான சொற்கள் மிகவும் முக்கியம்.",
          en: "On a phone call, listeners rely on your words alone — polite framing keeps the conversation calm and cooperative.",
        }
      : {
          ta: "முறையான தொலைபேசி அழைப்புக்கு மிகவும் சரியான தொனி. இதே தெளிவோடு விவரங்களைக் கேளுங்கள்.",
          en: "Your phrasing is calm and respectful — ideal for formal phone conversations.",
        };
  }
  if (mode === "social") {
    return errorCode
      ? {
          ta: "அன்றாடச் சூழ்நிலைகளில் இயல்பான மரியாதைச் சொற்களைப் பயன்படுத்தினால் உரையாடல் இனிமையாக இருக்கும்.",
          en: "In cafés and shops, softer everyday phrases sound warm and welcoming to the other person.",
        }
      : {
          ta: "மிகவும் நட்பான, இயல்பான ஆங்கிலம்! அன்றாட உரையாடலுக்கு இது அழகாகப் பொருந்துகிறது.",
          en: "That sounds warm and natural for everyday social situations.",
        };
  }
  return errorCode
    ? {
        ta: "இந்தச் சிறிய மாற்றத்தைத் தினசரி உரையாடலில் பழகினால் உங்கள் ஆங்கிலம் மிக இயல்பாக ஒலிக்கும்.",
        en: "Practicing this one small shift in daily chat helps your spoken English sound effortless.",
      }
    : {
        ta: "நல்ல இயல்பான ஓட்டம்! தயங்காமல் உங்கள் எண்ணங்களை விரிவாகப் பேசுங்கள்.",
        en: "Your flow sounds natural and relaxed. Feel free to add one more detail.",
      };
}

function pickFollowUpReply(
  mode: CoachMode,
  userText: string,
  turnCount: number
): { replyEn: string; replyTa: string; followUp: string } {
  const lower = userText.toLowerCase();

  if (mode === "interview") {
    if (lower.includes("name") || lower.includes("myself") || lower.includes("from") || lower.includes("graduate")) {
      return {
        replyEn: "Thank you for sharing that. It is great to meet you! What would you say is your biggest strength when working in a team?",
        replyTa: "நன்றி! உங்களை அறிந்ததில் மகிழ்ச்சி. ஒரு குழுவில் பணியாற்றும்போது உங்கள் மிகப்பெரிய பலம் என்ன என்று சொல்வீர்கள்?",
        followUp: "My biggest strength is staying calm and helping my teammates solve problems.",
      };
    }
    if (lower.includes("strength") || lower.includes("skill") || lower.includes("learn") || lower.includes("team")) {
      return {
        replyEn: "That is a strong quality to bring to any role. Could you tell me about a small challenge you handled recently?",
        replyTa: "அது மிகச்சிறந்த குணம்! சமீபத்தில் நீங்கள் சமாளித்த ஒரு சிறிய சவாலைப் பற்றிச் சொல்ல முடியுமா?",
        followUp: "Recently, I helped fix an urgent project issue by checking the details step by step.",
      };
    }
    const pool = [
      {
        replyEn: "I appreciate your honest answer. Why are you interested in joining this role right now?",
        replyTa: "உங்கள் நேர்மையான பதிலுக்கு நன்றி. இப்போது இந்தப் பணியில் சேர ஏன் விரும்புகிறீர்கள்?",
        followUp: "I want to grow my skills and contribute to a team where I can learn every day.",
      },
      {
        replyEn: "That makes sense. Where do you hope to see yourself in the next two years?",
        replyTa: "புரிகிறது. அடுத்த இரண்டு ஆண்டுகளில் நீங்கள் உங்களை எந்த நிலையில் பார்க்க விரும்புகிறீர்கள்?",
        followUp: "In two years, I hope to take on more responsibility and guide newer teammates.",
      },
    ];
    return pool[turnCount % pool.length];
  }

  if (mode === "office") {
    const pool = [
      {
        replyEn: "Got it, thanks for the clear update. Is there anything slowing you down or blocking your work today?",
        replyTa: "நன்றி, தெளிவான தகவல். இன்று உங்கள் பணியில் ஏதேனும் தடை உள்ளதா?",
        followUp: "Everything is moving well, though I would appreciate a quick review later today.",
      },
      {
        replyEn: "That sounds like a solid plan. Should we share this update with the client before five o’clock?",
        replyTa: "நல்ல திட்டம்! இதை மாலை ஐந்து மணிக்கு முன் வாடிக்கையாளரிடம் பகிரலாமா?",
        followUp: "Yes, could we please review the final note together before sending it?",
      },
    ];
    return pool[turnCount % pool.length];
  }

  if (mode === "call") {
    const pool = [
      {
        replyEn: "I understand your concern, and I am happy to help. Could you please share when you first noticed this issue?",
        replyTa: "உங்கள் சிரமம் புரிகிறது. இந்தப் பிரச்சினையை நீங்கள் எப்போது முதலில் கவனித்தீர்கள்?",
        followUp: "I noticed it yesterday evening when I checked my account statement.",
      },
      {
        replyEn: "Thank you for confirming. Would you prefer an email confirmation once I resolve this for you?",
        replyTa: "உறுதிப்படுத்தியதற்கு நன்றி. இதைச் சரிசெய்ததும் மின்னஞ்சல் மூலம் தகவல் அனுப்பலாமா?",
        followUp: "Yes, please send me a confirmation email when it is updated.",
      },
    ];
    return pool[turnCount % pool.length];
  }

  if (mode === "social") {
    const pool = [
      {
        replyEn: "Great choice! Would you like anything warm with that, or are you heading somewhere fun after this?",
        replyTa: "நல்ல தேர்வு! இதனுடன் ஏதேனும் சூடாக வேண்டுமா, அல்லது இதற்குப் பிறகு எங்காவது செல்கிறீர்களா?",
        followUp: "I would like a filter coffee, please. After this, I am meeting a friend.",
      },
      {
        replyEn: "That sounds lovely! How long have you been living in this city?",
        replyTa: "கேட்பதற்கே மகிழ்ச்சியாக உள்ளது! இந்த ஊரில் நீங்கள் எவ்வளவு காலமாக வசிக்கிறீர்கள்?",
        followUp: "I have been living here for about three years, and I really enjoy it.",
      },
    ];
    return pool[turnCount % pool.length];
  }

  // Free chat
  if (lower.includes("good") || lower.includes("fine") || lower.includes("great") || lower.includes("happy")) {
    return {
      replyEn: "I am glad to hear that! What is one interesting thing you did or learned today?",
      replyTa: "கேட்க மிகவும் மகிழ்ச்சி! இன்று நீங்கள் செய்த அல்லது கற்ற ஒரு சுவாரசியமான விஷயம் என்ன?",
      followUp: "Today I practiced speaking English and finished reading a short article.",
    };
  }
  if (lower.includes("tired") || lower.includes("busy") || lower.includes("stress")) {
    return {
      replyEn: "That sounds like a full day. Take a slow breath — what helps you relax in the evening?",
      replyTa: "இன்று உங்களுக்கு நிறைய வேலை போல் தெரிகிறது. மாலையில் ஓய்வெடுக்க நீங்கள் என்ன செய்வீர்கள்?",
      followUp: "I usually listen to music and take a short walk outside.",
    };
  }
  const pool = [
    {
      replyEn: "Thanks for telling me! If you could pick one topic to practice speaking about this week, what would it be?",
      replyTa: "பகிர்ந்ததற்கு நன்றி! இந்த வாரம் எந்தத் தலைப்பில் ஆங்கிலம் பேசப் பழக விரும்புகிறீர்கள்?",
      followUp: "I would like to practice speaking confidently during office meetings.",
    },
    {
      replyEn: "Interesting! Could you explain that in one more sentence using a simple example?",
      replyTa: "சுவாரசியமாக உள்ளது! இதை ஒரு எளிய உதாரணத்துடன் இன்னும் ஒரு வாக்கியத்தில் சொல்ல முடியுமா?",
      followUp: "For example, I try to speak in English for ten minutes every morning.",
    },
  ];
  return pool[turnCount % pool.length];
}

export function generateCoachTurn(input: {
  message: string;
  mode: CoachMode;
  history?: CoachHistoryMessage[];
  mistakeCounts?: Record<string, number>;
}): CoachTurnResponse {
  const { message, mode, history = [], mistakeCounts = {} } = input;
  const turnCount = history.filter((m) => m.role === "user").length;

  const feedback = generateRecastFeedback(message, {
    mistakeCounts,
    contextType: "scenario",
  });

  const why = getContextualWhy(mode, feedback.errorCode);
  const next = pickFollowUpReply(mode, message, turnCount);
  const detectedPatternLabel =
    feedback.errorCode && ERROR_LABELS[feedback.errorCode]
      ? {
          ta: ERROR_LABELS[feedback.errorCode].ta,
          en: ERROR_LABELS[feedback.errorCode].en,
        }
      : undefined;

  // What Meera speaks aloud: gentle recast (if needed) + natural conversational follow-up
  const cleanRecast = feedback.recast?.trim().replace(/[.!?]+$/, "");
  const spokenText = cleanRecast
    ? `Good try! In this situation, a more natural way to say it is: ${cleanRecast}. ${next.replyEn}`
    : `${next.replyEn}`;

  return {
    replyEn: next.replyEn,
    replyTa: next.replyTa,
    spokenText,
    feedback,
    whyThisContextTa: why.ta,
    whyThisContextEn: why.en,
    suggestedFollowUp: next.followUp,
    detectedPatternLabel,
  };
}

export interface SpeakingPatternInsight {
  totalTurns: number;
  averageWords: number;
  topHabits: Array<{
    code: string;
    count: number;
    labelTa: string;
    labelEn: string;
    fixTa: string;
    fixEn: string;
  }>;
  focusSummaryTa: string;
  focusSummaryEn: string;
}

export function analyzeSpeakingPatterns(
  transcripts: string[],
  mistakeCounts: Record<string, number>
): SpeakingPatternInsight {
  const totalTurns = transcripts.length;
  const totalWords = transcripts.reduce(
    (sum, t) => sum + t.trim().split(/\s+/).filter(Boolean).length,
    0
  );
  const averageWords =
    totalTurns === 0 ? 0 : Math.round((totalWords / totalTurns) * 10) / 10;

  const topHabits = Object.entries(mistakeCounts)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([code, count]) => {
      const meta = ERROR_LABELS[code] ?? {
        ta: "பேச்சுப் பழக்கம்",
        en: code.replace(/_/g, " ").toLowerCase(),
        fixTa: "மெதுவாக முழு வாக்கியமாகப் பேசிப் பழகுங்கள்.",
        fixEn: "Slow down slightly and try a full, polite sentence.",
      };
      return {
        code,
        count,
        labelTa: meta.ta,
        labelEn: meta.en,
        fixTa: meta.fixTa,
        fixEn: meta.fixEn,
      };
    });

  let focusSummaryTa =
    "மீராவுடன் இன்னும் 2–3 வாக்கியங்கள் பேசுங்கள். உங்கள் வழக்கமான பேச்சுப் பழக்கத்தை நான் இங்கே தொகுத்துக் காட்டுவேன்.";
  let focusSummaryEn =
    "Speak a few turns with Meera and I will highlight your regular speaking habits and next focus area here.";

  if (topHabits.length > 0) {
    focusSummaryTa = `இப்போது நீங்கள் கவனம் செலுத்த வேண்டிய முக்கியப் பகுதி: ${topHabits[0].labelTa}. ${topHabits[0].fixTa}`;
    focusSummaryEn = `Your top focus right now: ${topHabits[0].labelEn}. ${topHabits[0].fixEn}`;
  } else if (totalTurns > 0) {
    focusSummaryTa =
      "மிகவும் தெளிவாகப் பேசுகிறீர்கள்! அடுத்ததாக இன்னும் நீண்ட, இயல்பான வாக்கியங்களை முயற்சி செய்யுங்கள்.";
    focusSummaryEn =
      "Your sentences are clean and clear! Next, try adding one extra detail to stretch your fluency.";
  }

  return {
    totalTurns,
    averageWords,
    topHabits,
    focusSummaryTa,
    focusSummaryEn,
  };
}
