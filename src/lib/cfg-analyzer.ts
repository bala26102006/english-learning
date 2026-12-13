import { normalizeText } from "./utils";

/**
 * Context-Free Grammar (CFG) Sentence Structure Analyzer
 * -------------------------------------------------------
 * Uses lightweight POS tagging and CFG production patterns to inspect
 * how a learner's English sentence is structured:
 *   S        -> NP VP | POLITE_REQ | INTRO_FRAME
 *   POLITE   -> MODAL PRON ("please")? VP
 *   INTRO    -> ("my" "name" "is" | "i" "am") NP
 *   NP       -> DET? ADJ* NOUN | PRON
 *   VP       -> VERB NP? TIME?
 */

export type PosTag =
  | "PRON"
  | "MODAL"
  | "DET"
  | "BE"
  | "VERB"
  | "NOUN"
  | "PREP"
  | "TIME"
  | "POLITE"
  | "OTHER";

export interface CfgAnalysis {
  matchedRule:
    | "POLITE_REQUEST"
    | "SELF_INTRO"
    | "DECLARATIVE_SVO"
    | "IMPERATIVE_COMMAND"
    | "FRAGMENT"
    | "TRANSFER_ERROR";
  production: string;
  valid: boolean;
  tags: Array<{ word: string; pos: PosTag }>;
  structureNoteTa: string;
  structureNoteEn: string;
}

const PRONOUNS = new Set(["i", "you", "he", "she", "it", "we", "they", "me", "my", "this", "myself"]);
const MODALS = new Set(["could", "would", "can", "may", "will", "should"]);
const DETS = new Set(["a", "an", "the", "some", "this", "that"]);
const BE_VERBS = new Set(["am", "is", "are", "was", "were"]);
const COMMON_VERBS = new Set([
  "want",
  "need",
  "like",
  "have",
  "has",
  "had",
  "go",
  "goes",
  "went",
  "buy",
  "bought",
  "give",
  "show",
  "tell",
  "send",
  "help",
  "check",
  "work",
  "works",
  "live",
  "lives",
  "study",
  "enjoy",
  "speak",
  "learn",
  "noticed",
  "come",
  "came",
  "see",
  "saw",
]);
const PREPS = new Set(["to", "from", "in", "on", "at", "for", "with", "by", "about", "of"]);
const TIME_WORDS = new Set(["yesterday", "today", "tomorrow", "now", "morning", "evening", "later"]);
const POLITE_WORDS = new Set(["please", "excuse", "sorry", "thank", "thanks"]);

function tagWord(word: string): PosTag {
  if (POLITE_WORDS.has(word)) return "POLITE";
  if (MODALS.has(word)) return "MODAL";
  if (BE_VERBS.has(word)) return "BE";
  if (DETS.has(word)) return "DET";
  if (PRONOUNS.has(word)) return "PRON";
  if (TIME_WORDS.has(word)) return "TIME";
  if (PREPS.has(word)) return "PREP";
  if (COMMON_VERBS.has(word)) return "VERB";
  if (word.length >= 2) return "NOUN";
  return "OTHER";
}

export function analyzeSentenceCFG(input: string): CfgAnalysis {
  const norm = normalizeText(input);
  const words = norm.split(" ").filter(Boolean);
  const tags = words.map((word) => ({ word, pos: tagWord(word) }));

  if (words.length < 3) {
    return {
      matchedRule: "FRAGMENT",
      production: "FRAG → W+",
      valid: false,
      tags,
      structureNoteTa: "முழு CFG அமைப்பு: எழுவாய் + வினை + பொருள் (Subject + Verb + Object).",
      structureNoteEn: "Incomplete fragment — aim for a full S → NP + VP sentence.",
    };
  }

  // Tamil-transfer self-intro rule: "myself [Name]"
  if (words[0] === "myself" || (words[0] === "i" && words[1] === "myself")) {
    return {
      matchedRule: "TRANSFER_ERROR",
      production: "S → *SELF_REF NP (invalid)",
      valid: false,
      tags,
      structureNoteTa: "‘Myself + பெயர்’ சரியான ஆங்கில வாக்கிய அமைப்பு அல்ல. ‘My name is + பெயர்’ என அமைக்கவும்.",
      structureNoteEn: "Rule mismatch: English requires INTRO → 'My name is' + NP instead of 'Myself' + NP.",
    };
  }

  // Polite modal request: MODAL PRON ...
  if (tags[0]?.pos === "MODAL" && tags[1]?.pos === "PRON") {
    return {
      matchedRule: "POLITE_REQUEST",
      production: "S → MODAL PRON POLITE? VP",
      valid: true,
      tags,
      structureNoteTa: "சிறப்பான மரியாதை வாக்கிய அமைப்பு (MODAL + PRON + VP).",
      structureNoteEn: "Valid polite frame: MODAL + PRON + VP.",
    };
  }

  // Self-intro frame: "my name is ..." or "i am ..."
  if (
    (words[0] === "my" && words[1] === "name" && words[2] === "is") ||
    (words[0] === "i" && words[1] === "am") ||
    (words[0] === "this" && words[1] === "is")
  ) {
    return {
      matchedRule: "SELF_INTRO",
      production: "S → INTRO_FRAME NP",
      valid: true,
      tags,
      structureNoteTa: "சரியான அறிமுக வாக்கிய அமைப்பு (INTRO + NP).",
      structureNoteEn: "Valid introduction structure: INTRO_FRAME + NP.",
    };
  }

  // Imperative command: starts directly with a verb like "give me", "show me", "tell me"
  if (tags[0]?.pos === "VERB") {
    return {
      matchedRule: "IMPERATIVE_COMMAND",
      production: "S → VP (imperative)",
      valid: false,
      tags,
      structureNoteTa: "நேரடிக் கட்டளை அமைப்பு (VP மட்டும்). மரியாதைக்கு முன் ‘Could you please’ சேர்க்கவும்.",
      structureNoteEn: "Bare imperative (VP only). Prepend MODAL + PRON ('Could you please') to sound polite.",
    };
  }

  // Standard declarative: PRON/DET/NOUN + BE/VERB/MODAL
  const hasSubject = tags[0]?.pos === "PRON" || tags[0]?.pos === "DET" || tags[0]?.pos === "NOUN";
  const hasVerb = tags.some((t) => t.pos === "VERB" || t.pos === "BE" || t.pos === "MODAL");

  if (hasSubject && hasVerb) {
    return {
      matchedRule: "DECLARATIVE_SVO",
      production: "S → NP VP",
      valid: true,
      tags,
      structureNoteTa: "நல்ல வாக்கிய அமைப்பு (எழுவாய் NP + வினை VP).",
      structureNoteEn: "Well-formed declarative sentence (S → NP + VP).",
    };
  }

  return {
    matchedRule: "FRAGMENT",
    production: "S → NP? VP?",
    valid: false,
    tags,
    structureNoteTa: "தெளிவான எழுவாய் (Subject) மற்றும் வினைச்சொல்லை (Verb) சேர்த்து அமைக்கவும்.",
    structureNoteEn: "Missing a clear subject (NP) or verb (VP) — try adding both.",
  };
}
