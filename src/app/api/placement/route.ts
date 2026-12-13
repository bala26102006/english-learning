import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { PLACEMENT_QUESTIONS } from "@/lib/content-data";
import {
  gradeSituationResponse,
  gradeSpeakingMatch,
  gradeTranslation,
} from "@/lib/ai-feedback";
import { evaluatePlacementRubric } from "@/lib/feedback";

export async function GET() {
  try {
    const dbQuestions = await prisma.placementQuestion.findMany({
      orderBy: { order: "asc" },
    });
    if (dbQuestions.length > 0) {
      return NextResponse.json({
        questions: dbQuestions.map((q) => ({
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
          correctIndex: q.correctIndex ?? undefined,
          accepted: q.acceptedJson
            ? (JSON.parse(q.acceptedJson) as string[])
            : undefined,
          keywords: q.keywordsJson
            ? (JSON.parse(q.keywordsJson) as string[][])
            : undefined,
          requiresPolite: q.requiresPolite,
        })),
        source: "db",
      });
    }
  } catch (err) {
    console.warn("GET /api/placement fallback:", err);
  }
  return NextResponse.json({ questions: PLACEMENT_QUESTIONS, source: "seed" });
}

const submitSchema = z.object({
  answers: z.array(
    z.object({
      code: z.string(),
      selectedIndex: z.number().nullable().optional(),
      text: z.string().optional(),
      skipped: z.boolean().optional(),
    })
  ),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = submitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid placement data" }, { status: 400 });
    }

    const byCode = new Map(PLACEMENT_QUESTIONS.map((q) => [q.code, q]));
    const grammar: number[] = [];
    const vocab: number[] = [];
    const translation: number[] = [];
    const speaking: number[] = [];
    let criticalPassedCount = 0;

    for (const ans of parsed.data.answers) {
      const q = byCode.get(ans.code);
      if (!q) continue;
      if (ans.skipped) {
        if (q.kind === "grammar") grammar.push(0);
        else if (q.kind === "vocab") vocab.push(0);
        else if (q.kind === "translation") translation.push(0);
        else if (q.kind === "speaking") speaking.push(0);
        continue;
      }
      if (q.kind === "grammar") {
        grammar.push(ans.selectedIndex === q.correctIndex ? 1 : 0);
      } else if (q.kind === "vocab") {
        vocab.push(ans.selectedIndex === q.correctIndex ? 1 : 0);
      } else if (q.kind === "translation") {
        translation.push(
          gradeTranslation(ans.text ?? "", q.accepted ?? [], q.keywords ?? []) / 100
        );
      } else if (q.kind === "speaking") {
        speaking.push(
          gradeSpeakingMatch(q.contextAudio ?? q.promptEn, ans.text ?? "") / 100
        );
      } else if (q.kind === "situation") {
        const s = gradeSituationResponse(
          ans.text ?? "",
          q.keywords ?? [],
          Boolean(q.requiresPolite)
        );
        if (s >= 60) criticalPassedCount++;
      }
    }

    const avg = (arr: number[]) =>
      arr.length === 0 ? 0 : arr.reduce((a, b) => a + b, 0) / arr.length;

    const rubric = evaluatePlacementRubric({
      grammarRatio: avg(grammar),
      vocabularyRatio: avg(vocab),
      translationRatio: avg(translation),
      speakingRatio: avg(speaking),
      criticalPassedCount,
    });

    const session = await getServerSession(authOptions).catch(() => null);
    const userId = (session?.user as { id?: string } | undefined)?.id ?? null;

    let savedId: string | null = null;
    try {
      const saved = await prisma.placementResult.create({
        data: {
          userId,
          answersJson: JSON.stringify(parsed.data.answers),
          score: rubric.score,
          assignedLevel: rubric.assignedLevel,
        },
      });
      savedId = saved.id;
      if (userId) {
        await prisma.user.update({
          where: { id: userId },
          data: { currentLevel: rubric.assignedLevel },
        });
      }
    } catch (dbErr) {
      console.warn("Could not persist placement result:", dbErr);
    }

    return NextResponse.json({
      id: savedId,
      overallScore: rubric.score,
      score: rubric.score,
      level: rubric.assignedLevel.toLowerCase(),
      assignedLevel: rubric.assignedLevel,
      grammarScore: Math.round(avg(grammar) * 100),
      vocabScore: Math.round(avg(vocab) * 100),
      writingScore: Math.round(avg(translation) * 100),
      speakingScore: Math.round(avg(speaking) * 100),
      situationScore: Math.round((criticalPassedCount / 5) * 100),
      rationaleTa: rubric.rationaleTa,
      rationaleEn: rubric.rationaleEn,
      completedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("POST /api/placement error:", error);
    return NextResponse.json({ error: "Failed to score placement" }, { status: 500 });
  }
}
