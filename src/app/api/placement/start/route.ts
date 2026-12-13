import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PLACEMENT_QUESTIONS } from "@/lib/content-data";

export async function POST() {
  try {
    const dbQuestions = await prisma.placementQuestion.findMany({
      orderBy: { order: "asc" },
    });

    const questions =
      dbQuestions.length > 0
        ? dbQuestions.map((q) => ({
            code: q.code,
            kind: q.kind,
            difficulty: q.difficulty,
            order: q.order,
            promptTa: q.promptTa ?? undefined,
            promptEn: q.promptEn,
            contextAudio: q.contextAudio ?? undefined,
            options: q.optionsJson
              ? (JSON.parse(q.optionsJson) as string[])
              : undefined,
            requiresPolite: q.requiresPolite,
          }))
        : PLACEMENT_QUESTIONS;

    return NextResponse.json({
      sessionId: `plc-${Date.now()}`,
      questions,
      total: questions.length,
      rubricWeights: {
        grammar: 0.3,
        vocabulary: 0.2,
        translation: 0.25,
        speaking: 0.25,
      },
    });
  } catch (error) {
    console.error("placement/start error:", error);
    return NextResponse.json({
      sessionId: `plc-${Date.now()}`,
      questions: PLACEMENT_QUESTIONS,
      total: PLACEMENT_QUESTIONS.length,
    });
  }
}
