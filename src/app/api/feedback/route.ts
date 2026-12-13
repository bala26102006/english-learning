import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { generateRecastFeedback } from "@/lib/ai-feedback";
import { analyzeAttempt, getNextSpacedReviewDate } from "@/lib/feedback";

const feedbackSchema = z.object({
  transcript: z.string().min(1).max(600),
  contextType: z.enum(["lesson", "scenario"]).default("scenario"),
  contextSlug: z.string().optional(),
  modelAnswer: z.string().optional(),
  previousErrorCode: z.string().nullable().optional(),
  mistakeCounts: z.record(z.number()).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = feedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a spoken or typed sentence." },
        { status: 400 }
      );
    }

    const { transcript, contextType, contextSlug, modelAnswer, previousErrorCode, mistakeCounts } =
      parsed.data;

    const feedback = generateRecastFeedback(transcript, {
      modelAnswer,
      previousErrorCode,
      mistakeCounts,
      contextType,
    });
    const analysis = analyzeAttempt(transcript, modelAnswer);

    try {
      const session = await getServerSession(authOptions).catch(() => null);
      let userId = (session?.user as { id?: string } | undefined)?.id ?? null;
      if (!userId) {
        const demo = await prisma.user.findUnique({
          where: { email: "learner@pesalam.app" },
          select: { id: true },
        });
        userId = demo?.id ?? null;
      }

      if (userId) {
        const lesson =
          contextSlug && contextType === "lesson"
            ? await prisma.lesson.findFirst({ where: { slug: contextSlug } })
            : null;
        const scenario =
          contextSlug && contextType === "scenario"
            ? await prisma.scenario.findFirst({ where: { slug: contextSlug } })
            : null;

        const attempt = await prisma.speakingAttempt.create({
          data: {
            userId,
            lessonId: lesson?.id ?? null,
            scenarioId: scenario?.id ?? null,
            transcript,
            ...analysis.scores,
          },
        });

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

          const existing = await prisma.errorPattern.findUnique({
            where: { userId_errorType: { userId, errorType: issue.errorType } },
          });
          const count = (existing?.occurrenceCount ?? 0) + 1;
          await prisma.errorPattern.upsert({
            where: { userId_errorType: { userId, errorType: issue.errorType } },
            update: {
              occurrenceCount: count,
              nextReviewDate: getNextSpacedReviewDate(count),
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
    } catch (dbErr) {
      console.warn("Could not persist SpeakingAttempt/Feedback:", dbErr);
    }

    return NextResponse.json({
      ...feedback,
      recastMessage: analysis.recastMessage,
      scores: analysis.scores,
    });
  } catch (error) {
    console.error("Feedback POST error:", error);
    return NextResponse.json(
      { error: "Could not analyze speech right now." },
      { status: 500 }
    );
  }
}
