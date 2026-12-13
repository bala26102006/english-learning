import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/can['’]t/g, "cannot")
    .replace(/won['’]t/g, "will not")
    .replace(/don['’]t/g, "do not")
    .replace(/didn['’]t/g, "did not")
    .replace(/i['’]m/g, "i am")
    .replace(/it['’]s/g, "it is")
    .replace(/['’]d\b/g, " would")
    .replace(/['’]ve\b/g, " have")
    .replace(/['’]re\b/g, " are")
    .replace(/n['’]t\b/g, " not")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export type LevelId = "beginner" | "intermediate" | "pro" | "fluency";

export const LEVEL_META: Record<
  LevelId,
  {
    ta: string;
    en: string;
    cefr: string;
    descriptionTa: string;
    descriptionEn: string;
  }
> = {
  beginner: {
    ta: "தொடக்கம்",
    en: "Beginner",
    cefr: "A1–A2",
    descriptionTa: "அடிப்படை வாக்கியங்கள் மற்றும் அன்றாட அறிமுகங்களில் இருந்து மென்மையாகத் தொடங்குவோம்.",
    descriptionEn: "Start gently with core sentence patterns and everyday introductions.",
  },
  intermediate: {
    ta: "இடைநிலை",
    en: "Intermediate",
    cefr: "B1",
    descriptionTa: "உங்களுக்கு அடிப்படை புரிகிறது. இப்போது மரியாதையாகவும் இயல்பாகவும் பேசப் பழகுவோம்.",
    descriptionEn: "You know the basics. Now let’s build polite, natural everyday speech.",
  },
  pro: {
    ta: "நிபுணர்",
    en: "Pro",
    cefr: "B2",
    descriptionTa: "நம்பிக்கையுடன் பேசுகிறீர்கள். வேலை மற்றும் முக்கிய சூழ்நிலைகளை இன்னும் கூர்மைப்படுத்தலாம்.",
    descriptionEn: "You speak with confidence. Let’s sharpen workplace and formal situations.",
  },
  fluency: {
    ta: "சரளப் பாதை",
    en: "Fluency-Track",
    cefr: "C1",
    descriptionTa: "மிகச்சிறந்த ஆங்கிலம்! இனி இயல்பான ஓட்டம், தொனி மற்றும் துல்லியத்தில் கவனம் செலுத்துவோம்.",
    descriptionEn: "Strong command of English! Now refine flow, tone, and subtle nuance.",
  },
};
