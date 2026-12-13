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
      return NextResponse.json(
        { error: "Invalid placement submission" },
        { status: 400 }
      );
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

      let ratio = 0;
      if (!ans.skipped) {
        if (q.kind === "grammar") {
          ratio = ans.selectedIndex === q.correctIndex ? 1 : 0;
          grammar.push(ratio);
        } else if (q.kind === "vocab") {
          ratio = ans.selectedIndex === q.correctIndex ? 1 : 0;
          vocab.push(ratio);
        } else if (q.kind === "translation") {
          ratio =
            gradeTranslation(ans.text ?? "", q.accepted ?? [], q.keywords ?? []) /
            100;
          translation.push(ratio);
        } else if (q.kind === "speaking") {
          ratio =
            gradeSpeakingMatch(q.contextAudio ?? q.promptEn, ans.text ?? "") / 100;
          speaking.push(ratio);
        } else if (q.kind === "situation") {
          const score = gradeSituationResponse(
            ans.text ?? "",
            q.keywords ?? [],
            Boolean(q.requiresPolite)
          );
          if (score >= 60) criticalPassedCount++;
        }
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

    let resultId: string | null = null;
    try {
      const saved = await prisma.placementResult.create({
        data: {
          userId,
          answersJson: JSON.stringify(parsed.data.answers),
          score: rubric.score,
          assignedLevel: rubric.assignedLevel,
        },
      });
      resultId = saved.id;

      if (userId) {
        await prisma.user.update({
          where: { id: userId },
          data: { currentLevel: rubric.assignedLevel },
        });
      }
    } catch (dbErr) {
      console.warn("Could not persist PlacementResult:", dbErr);
    }

    return NextResponse.json({
      id: resultId,
      score: rubric.score,
      assignedLevel: rubric.assignedLevel,
      level: rubric.assignedLevel.toLowerCase(),
      criticalPassedCount,
      rationaleTa: rubric.rationaleTa,
      rationaleEn: rubric.rationaleEn,
    });
  } catch (error) {
    console.error("placement/submit error:", error);
    return NextResponse.json(
      { error: "Failed to score placement test" },
      { status: 500 }
    );
  }
}
