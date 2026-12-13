import { normalizeText } from "./utils";
import type { CoachMode } from "./coach-engine";

/**
 * Lightweight RAG (Retrieval-Augmented Generation) Knowledge Base
 * ----------------------------------------------------------------
 * Curated Tamil-first English communication & pronunciation guides.
 * Retrieved context is injected into BOTH:
 *   1. Real OpenAI LLM prompts (when OPENAI_API_KEY is configured)
 *   2. Local deterministic coaching explanations (offline fallback)
 *
 * To upgrade to vector search later (pgvector / Pinecone / OpenAI embeddings):
 *   Replace the scoring logic in `retrieveCoachingContext()` while keeping
 *   the `RagSnippet[]` return shape.
 */

export interface RagSnippet {
  id: string;
  titleEn: string;
  titleTa: string;
  modes: CoachMode[];
  tags: string[];
  guidanceEn: string;
  guidanceTa: string;
  exampleEn: string;
}

const KNOWLEDGE_CORPUS: RagSnippet[] = [
  {
    id: "rag-self-intro",
    titleEn: "Self-Introduction (No 'Myself')",
    titleTa: "அறிமுகம் ('Myself' தவிர்ப்பு)",
    modes: ["interview", "free", "social", "office"],
    tags: ["myself", "name", "introduce", "introduction", "interview", "hi", "hello", "from"],
    guidanceEn:
      "Tamil speakers often translate 'நான் என்னை அறிமுகம்...' into 'Myself [Name]'. In natural and interview English, always open with 'My name is [Name]' or 'I am [Name]'.",
    guidanceTa:
      "நேர்காணலிலும் அன்றாட உரையாடலிலும் 'Myself Bala' என்பதைத் தவிர்த்து 'My name is Bala' அல்லது 'I am Bala' என்று தொடங்குங்கள்.",
    exampleEn: "My name is Bala, and I am from Chennai.",
  },
  {
    id: "rag-polite-requests",
    titleEn: "Polite Requests ('Could you please')",
    titleTa: "மரியாதையான கோரிக்கைகள்",
    modes: ["office", "call", "social", "free"],
    tags: ["give", "show", "tell", "send", "help", "please", "want", "need", "order", "ticket", "shirt"],
    guidanceEn:
      "Imperative openers like 'Give me' or 'I want' can sound blunt in English. Soften them with 'Could you please...' or 'I would like...'.",
    guidanceTa:
      "'Give me' அல்லது 'I want' சற்று நேரடியாகத் தோன்றும். மரியாதைக்கு 'Could you please...' அல்லது 'I would like...' சேர்க்கவும்.",
    exampleEn: "Could you please share the details by email?",
  },
  {
    id: "rag-articles",
    titleEn: "Articles (a / an / the)",
    titleTa: "Articles (a / an / the)",
    modes: ["free", "interview", "office", "social", "call"],
    tags: ["pen", "book", "job", "shirt", "cup", "ticket", "room", "doctor", "manager", "engineer", "bought", "need", "want"],
    guidanceEn:
      "Tamil has no equivalent for 'a', 'an', or 'the'. Always place 'a' or 'an' before a singular countable noun like 'a job', 'a shirt', or 'an engineer'.",
    guidanceTa:
      "தமிழில் a/an/the இல்லை. ஒரு பொருளைக் குறிப்பிடும் முன் 'a' அல்லது 'an' கட்டாயம் சேர்க்கவும் (எ.கா. a job, a shirt).",
    exampleEn: "I work as a software engineer.",
  },
  {
    id: "rag-past-tense",
    titleEn: "Yesterday & Past Tense Verbs",
    titleTa: "இறந்த கால வினைச்சொற்கள்",
    modes: ["free", "office", "interview", "call"],
    tags: ["yesterday", "last", "week", "ago", "go", "went", "buy", "bought", "come", "came", "see", "saw", "eat", "ate"],
    guidanceEn:
      "When a sentence has a past time marker like 'yesterday' or 'last week', shift the verb into its past form (go → went, buy → bought, see → saw).",
    guidanceTa:
      "'yesterday' அல்லது 'last week' வந்தால் வினையை இறந்த காலத்தில் (went, bought, saw) கூறுங்கள்.",
    exampleEn: "I noticed the charge yesterday evening.",
  },
  {
    id: "rag-subject-verb",
    titleEn: "Subject-Verb Agreement (he/she/it + s)",
    titleTa: "எழுவாய்–வினைப் பொருத்தம்",
    modes: ["free", "office", "interview"],
    tags: ["he", "she", "it", "goes", "has", "works", "lives", "needs", "wants", "office", "every"],
    guidanceEn:
      "In simple present tense, singular third-person subjects (he, she, it, my manager) require '-s' or '-es' on the verb.",
    guidanceTa:
      "he / she / it உடன் நிகழ்கால வினையில் '-s' சேர்க்கவும் (he goes, she works, it has).",
    exampleEn: "She works closely with the design team.",
  },
  {
    id: "rag-interview-structure",
    titleEn: "Interview Answer Structure (Present-Past-Future)",
    titleTa: "நேர்காணல் பதில் வடிவம்",
    modes: ["interview"],
    tags: ["interview", "strength", "experience", "role", "skill", "team", "graduate", "career", "why"],
    guidanceEn:
      "Frame interview answers in three crisp parts: who you are today, one concrete past result or strength, and why you are excited about this role.",
    guidanceTa:
      "நேர்காணல் பதிலை 3 சுருக்கமான பகுதிகளாகச் சொல்லுங்கள்: தற்போதைய நிலை, ஒரு பலம்/அனுபவம், இந்தப் பணியில் ஆர்வம்.",
    exampleEn: "I am a graduate with strong teamwork skills, and I am eager to contribute to this role.",
  },
  {
    id: "rag-phone-etiquette",
    titleEn: "Formal Phone Etiquette ('This is...')",
    titleTa: "தொலைபேசி உரையாடல் முறை",
    modes: ["call", "office"],
    tags: ["call", "phone", "account", "bank", "charge", "refund", "problem", "issue", "support", "speaking"],
    guidanceEn:
      "On phone calls, introduce yourself with 'This is [Name] speaking' instead of 'I am [Name]'. State the issue calmly before asking for action.",
    guidanceTa:
      "தொலைபேசியில் 'I am' என்பதை விட 'This is [Name] speaking' இயல்பானது. பிரச்சினையைத் தெளிவாகச் சொல்லிவிட்டு உதவி கேளுங்கள்.",
    exampleEn: "Good morning, this is Bala speaking. Could you please check my account?",
  },
  {
    id: "rag-pronunciation-vwl",
    titleEn: "Tamil-Friendly Pronunciation (v/w, s-clusters, l)",
    titleTa: "உச்சரிப்புக் குறிப்புகள் (v/w, school, l)",
    modes: ["free", "social", "interview"],
    tags: ["school", "very", "west", "love", "light", "pronunciation", "speak", "sound", "voice"],
    guidanceEn:
      "Start 'school' directly on 's' (not 'is-kool'). For 'v', touch upper teeth to lower lip; for 'w', round both lips.",
    guidanceTa:
      "'school' என்பதை 'இஸ்கூல்' அல்லாமல் 'sk-ool' என்று தொடங்குங்கள். 'v'க்கு மேல்பல் கீழ் உதட்டைத் தொடும்; 'w'க்கு உதட்டை உருட்டுங்கள்.",
    exampleEn: "I would love to visit very soon.",
  },
];

export interface RetrievedContext {
  snippets: RagSnippet[];
  formattedPromptContext: string;
}

export function retrieveCoachingContext(
  userQuery: string,
  mode: CoachMode,
  topK = 2
): RetrievedContext {
  const tokens = new Set(normalizeText(userQuery).split(" ").filter((t) => t.length > 1));

  const scored = KNOWLEDGE_CORPUS.map((snippet) => {
    let score = snippet.modes.includes(mode) ? 2 : 0;
    for (const tag of snippet.tags) {
      if (tokens.has(tag)) score += 3;
    }
    const haystack = normalizeText(`${snippet.titleEn} ${snippet.guidanceEn}`);
    for (const token of tokens) {
      if (token.length >= 4 && haystack.includes(token)) score += 1;
    }
    return { snippet, score };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map((entry) => entry.snippet);

  const formattedPromptContext = scored
    .map(
      (s, i) =>
        `[${i + 1}] ${s.titleEn}: ${s.guidanceEn} Example: "${s.exampleEn}"`
    )
    .join("\n");

  return { snippets: scored, formattedPromptContext };
}
