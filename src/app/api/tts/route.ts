import { NextResponse } from "next/server";
import { z } from "zod";
import { callSarvamTts } from "@/lib/ai-providers";

const ttsSchema = z.object({
  text: z.string().min(1).max(600),
  language: z.enum(["en-IN", "ta-IN"]).default("en-IN"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = ttsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid TTS payload" }, { status: 400 });
    }

    // Proxy to Sarvam AI when SARVAM_API_KEY is configured
    const audioBase64 = await callSarvamTts(
      parsed.data.text,
      parsed.data.language
    );
    if (audioBase64) {
      return NextResponse.json({
        mode: "sarvam",
        audioBase64,
        contentType: "audio/wav",
      });
    }

    // Mock mode: instruct client to use browser SpeechSynthesis (en-IN / ta-IN)
    return NextResponse.json({
      mode: "mock-browser-tts",
      text: parsed.data.text,
      language: parsed.data.language,
      message: "SARVAM_API_KEY not configured — using browser SpeechSynthesis.",
    });
  } catch (error) {
    console.error("POST /api/tts error:", error);
    return NextResponse.json({ error: "TTS failed" }, { status: 500 });
  }
}
