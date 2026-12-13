import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const hasSarvam = Boolean(process.env.SARVAM_API_KEY?.trim());
    const hasOpenAi = Boolean(process.env.OPENAI_API_KEY?.trim());
    const contentType = req.headers.get("content-type") ?? "";

    // Mock mode when no STT provider keys are configured
    if (!hasSarvam && !hasOpenAi) {
      return NextResponse.json({
        mode: "mock-browser-stt",
        transcript: null,
        message:
          "No SARVAM_API_KEY or OPENAI_API_KEY configured — use Web Speech API in the browser or text input fallback.",
      });
    }

    return NextResponse.json({
      mode: hasSarvam ? "sarvam-ready" : "openai-ready",
      receivedContentType: contentType,
      transcript: null,
      message: "Provider key detected. Wire multipart audio streaming here for production STT.",
    });
  } catch (error) {
    console.error("POST /api/stt error:", error);
    return NextResponse.json({ error: "STT failed" }, { status: 500 });
  }
}
