import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { generateCoachTurn } from "@/lib/coach-engine";
import { retrieveCoachingContext } from "@/lib/rag-knowledge";
import { analyzeSentenceCFG } from "@/lib/cfg-analyzer";
import { callOpenAiCoach, getConfiguredProviders } from "@/lib/ai-providers";
import { analyzeAttempt, getNextSpacedReviewDate } from "@/lib/feedback";

const coachRequestSchema = z.object({
  message: z.string().min(1).max(800),
  mode: z
    .enum(["free", "interview", "office", "social", "call"])
    .default("free"),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    )
    .optional(),
  mistakeCounts: z.record(z.number()).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = coachRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please speak or type a message first." },
        { status: 400 }
      );
    }

    const { message, mode, history = [], mistakeCounts } = parsed.data;
    const rag = retrieveCoachingContext(message, mode, 2);
    const cfg = analyzeSentenceCFG(message);
    const analysis = analyzeAttempt(message);

    let turn = generateCoachTurn({ message, mode, history, mistakeCounts });
    let provider: "openai-rag-cfg" | "local-rag-cfg" = "local-rag-cfg";

    const openAiTurn = await callOpenAiCoach({
      message,
      mode,
      history,
      rag,
      cfg,
    });

    if (openAiTurn) {
      provider = "openai-rag-cfg";
      const cleanRecast = openAiTurn.recast?.trim().replace(/[.!?]+$/, "");
      turn = {
        ...turn,
        replyEn: openAiTurn.replyEn,
        replyTa: openAiTurn.replyTa,
        whyThisContextEn: openAiTurn.whyThisContextEn,
        whyThisContextTa: openAiTurn.whyThisContextTa,
        suggestedFollowUp: openAiTurn.suggestedFollowUp,
        feedback: {
          ...turn.feedback,
          recast: openAiTurn.recast,
        },
        spokenText: cleanRecast
          ? `Good try! A more natural way to say it is: ${cleanRecast}. ${openAiTurn.replyEn}`
          : openAiTurn.replyEn,
      };
    }

    // Non-blocking DB persistence so Meera replies immediately without SQLite write lag
    void (async () => {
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
          const attempt = await prisma.speakingAttempt.create({
            data: {
              userId,
              transcript: message,
              ...analysis.scores,
            },
          });
          if (analysis.primaryIssue) {
            await prisma.feedback.create({
              data: {
                attemptId: attempt.id,
                errorType: analysis.primaryIssue.errorType,
                originalText: analysis.primaryIssue.originalText,
                correctedText: analysis.primaryIssue.correctedText,
                explanationTamil: analysis.primaryIssue.explanationTamil,
              },
            });
            const existing = await prisma.errorPattern.findUnique({
              where: {
                userId_errorType: {
                  userId,
                  errorType: analysis.primaryIssue.errorType,
                },
              },
            });
            const count = (existing?.occurrenceCount ?? 0) + 1;
            await prisma.errorPattern.upsert({
              where: {
                userId_errorType: {
                  userId,
                  errorType: analysis.primaryIssue.errorType,
                },
              },
              update: {
                occurrenceCount: count,
                nextReviewDate: getNextSpacedReviewDate(count),
              },
              create: {
                userId,
                errorType: analysis.primaryIssue.errorType,
                occurrenceCount: 1,
                masteryScore: 55,
                nextReviewDate: getNextSpacedReviewDate(1),
              },
            });
          }
        }
      } catch (dbErr) {
        console.warn("Could not persist coach SpeakingAttempt:", dbErr);
      }
    })();

    return NextResponse.json({
      ...turn,
      provider,
      configuredProviders: getConfiguredProviders(),
      ragSources: rag.snippets.map((s) => ({
        id: s.id,
        titleEn: s.titleEn,
        titleTa: s.titleTa,
      })),
      cfgAnalysis: {
        matchedRule: cfg.matchedRule,
        production: cfg.production,
        valid: cfg.valid,
        structureNoteTa: cfg.structureNoteTa,
        structureNoteEn: cfg.structureNoteEn,
      },
    });
  } catch (error) {
    console.error("Coach POST error:", error);
    return NextResponse.json(
      { error: "Meera is momentarily unavailable. Please try again." },
      { status: 500 }
    );
  }
}
