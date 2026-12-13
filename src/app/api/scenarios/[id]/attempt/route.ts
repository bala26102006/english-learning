import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { analyzeAttempt, getNextSpacedReviewDate } from "@/lib/feedback";

const attemptSchema = z.object({
  transcript: z.string().min(1).max(800),
  audioPath: z.string().optional(),
});

export async function POST(
  req: Request,
  context: { params: { id: string } }
) {
  try {
    const body = await req.json();
    const parsed = attemptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a spoken or typed transcript." },
        { status: 400 }
      );
    }

    const scenario = await prisma.scenario.findFirst({
      where: {
        OR: [{ id: context.params.id }, { slug: context.params.id }],
      },
    });

    const sampleResponses = scenario
      ? (JSON.parse(scenario.sampleResponsesJson) as string[])
      : [];
    const modelAnswer = sampleResponses[0];

    // Modular feedback engine (flags ONLY most important issue in UI)
    const analysis = analyzeAttempt(parsed.data.transcript, modelAnswer);

    const session = await getServerSession(authOptions).catch(() => null);
    let userId = (session?.user as { id?: string } | undefined)?.id ?? null;

    // For local testing without login, attribute to demo user if present
    if (!userId) {
      const demo = await prisma.user.findUnique({
        where: { email: "learner@pesalam.app" },
        select: { id: true },
      });
      userId = demo?.id ?? null;
    }

    let attemptId: string | null = null;
    if (userId) {
      const attempt = await prisma.speakingAttempt.create({
        data: {
          userId,
          scenarioId: scenario?.id ?? null,
          transcript: parsed.data.transcript,
          audioPath: parsed.data.audioPath ?? null,
          ...analysis.scores,
        },
      });
      attemptId = attempt.id;

      // Save primary issue AND any secondary issues silently for spaced repetition
      const allIssues = [
        ...(analysis.primaryIssue ? [analysis.primaryIssue] : []),
        ...analysis.silentIssues,
      ];

      for (const issue of allIssues) {
        await prisma.feedback.create({
          data: {
            attemptId: attempt.id,
            errorType: issue.errorType,
            originalText: issue.originalText,
            correctedText: issue.correctedText,
            explanationTamil: issue.explanationTamil,
          },
        });

        const existingPattern = await prisma.errorPattern.findUnique({
          where: {
            userId_errorType: { userId, errorType: issue.errorType },
          },
        });
        const nextCount = (existingPattern?.occurrenceCount ?? 0) + 1;
        const nextMastery = Math.max(
          10,
          (existingPattern?.masteryScore ?? 60) - 5
        );

        await prisma.errorPattern.upsert({
          where: {
            userId_errorType: { userId, errorType: issue.errorType },
          },
          update: {
            occurrenceCount: nextCount,
            masteryScore: nextMastery,
            nextReviewDate: getNextSpacedReviewDate(nextCount),
          },
          create: {
            userId,
            errorType: issue.errorType,
            occurrenceCount: 1,
            masteryScore: 55,
            nextReviewDate: getNextSpacedReviewDate(1),
          },
        });
      }
    }

    return NextResponse.json({
      attemptId,
      recastMessage: analysis.recastMessage,
      explanationTamil: analysis.explanationTamil,
      primaryIssue: analysis.primaryIssue,
      scores: analysis.scores,
      modelAnswer: modelAnswer ?? null,
      silentStoredCount: analysis.silentIssues.length,
    });
  } catch (error) {
    console.error("POST /api/scenarios/[id]/attempt error:", error);
    return NextResponse.json(
      { error: "Could not analyze scenario attempt." },
      { status: 500 }
    );
  }
}
