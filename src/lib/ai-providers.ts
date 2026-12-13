import type { CoachHistoryMessage, CoachMode } from "./coach-engine";
import type { CfgAnalysis } from "./cfg-analyzer";
import type { RetrievedContext } from "./rag-knowledge";

/**
 * Server-side External AI Provider Adapters
 * -----------------------------------------
 * All keys are read strictly from server environment variables (`process.env`).
 * Never expose these keys with `NEXT_PUBLIC_`.
 *
 * When a key is absent or left as a placeholder, each adapter returns `null`
 * so the application continues working smoothly with its local RAG + CFG engine.
 */

function isRealKey(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  return trimmed.length > 8 && !trimmed.endsWith("...");
}

export function getConfiguredProviders() {
  return {
    openai: isRealKey(process.env.OPENAI_API_KEY),
    sarvam: isRealKey(process.env.SARVAM_API_KEY),
    azureSpeech: isRealKey(process.env.SPEECH_KEY) && Boolean(process.env.SPEECH_REGION),
  };
}

export interface OpenAiCoachOutput {
  replyEn: string;
  replyTa: string;
  recast: string | null;
  whyThisContextEn: string;
  whyThisContextTa: string;
  suggestedFollowUp: string;
}

export async function callOpenAiCoach(params: {
  message: string;
  mode: CoachMode;
  history: CoachHistoryMessage[];
  rag: RetrievedContext;
  cfg: CfgAnalysis;
}): Promise<OpenAiCoachOutput | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!isRealKey(apiKey)) return null;

  const systemPrompt = [
    "You are Meera, a warm, patient Tamil-first English speaking partner and professional teacher.",
    `Current scenario mode: ${params.mode}.`,
    `CFG Sentence Structure Analysis: rule=${params.cfg.matchedRule}, production="${params.cfg.production}", valid=${params.cfg.valid}.`,
    params.rag.formattedPromptContext
      ? `Retrieved RAG Coaching Knowledge:\n${params.rag.formattedPromptContext}`
      : "",
    "Respond strictly as a JSON object with keys: replyEn, replyTa, recast (string or null), whyThisContextEn, whyThisContextTa, suggestedFollowUp.",
    "Be concise, encouraging, and explain why the phrasing fits this situation/position.",
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.5,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          ...params.history.slice(-6),
          { role: "user", content: params.message },
        ],
      }),
    }).finally(() => clearTimeout(timer));

    if (!response.ok) return null;
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = data.choices?.[0]?.message?.content;
    if (!raw) return null;
    return JSON.parse(raw) as OpenAiCoachOutput;
  } catch {
    return null;
  }
}

/**
 * Sarvam AI Tamil TTS adapter (https://api.sarvam.ai/text-to-speech)
 * Returns base64 WAV audio when SARVAM_API_KEY is configured.
 */
export async function callSarvamTts(
  text: string,
  targetLanguageCode: "ta-IN" | "en-IN" = "ta-IN"
): Promise<string | null> {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!isRealKey(apiKey)) return null;

  try {
    const response = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        inputs: [text],
        target_language_code: targetLanguageCode,
        model: "bulbul:v1",
      }),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { audios?: string[] };
    return data.audios?.[0] ?? null;
  } catch {
    return null;
  }
}

/**
 * Azure Speech Pronunciation Assessment readiness check.
 * Wire binary WAV upload here once client recording is enabled.
 */
export function getAzureSpeechConfig() {
  const key = process.env.SPEECH_KEY;
  const region = process.env.SPEECH_REGION || "eastus";
  if (!isRealKey(key)) return null;
  return {
    region,
    endpoint: `https://${region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1`,
  };
}
