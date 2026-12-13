import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export async function GET() {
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

    if (!userId) {
      return NextResponse.json({
        user: null,
        completedLessons: 0,
        recentAttempts: [],
        errorPatterns: [],
      });
    }

    const [user, progressRows, recentAttempts, errorPatterns, totalLessons] =
      await Promise.all([
        prisma.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            name: true,
            email: true,
            nativeLanguage: true,
            currentLevel: true,
            streak: true,
            totalMinutes: true,
            todayMinutes: true,
            dailyGoalMinutes: true,
          },
        }),
        prisma.userProgress.findMany({
          where: { userId, status: "COMPLETED" },
          select: { lessonId: true, score: true, completedAt: true },
        }),
        prisma.speakingAttempt.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            id: true,
            transcript: true,
            overallScore: true,
            createdAt: true,
          },
        }),
        prisma.errorPattern.findMany({
          where: { userId },
          orderBy: { nextReviewDate: "asc" },
          take: 5,
        }),
        prisma.lesson.count(),
      ]);

    return NextResponse.json({
      user,
      completedLessons: progressRows.length,
      totalLessons,
      recentAttempts,
      errorPatterns,
    });
  } catch (error) {
    console.error("GET /api/progress error:", error);
    return NextResponse.json(
      { error: "Could not load progress." },
      { status: 500 }
    );
  }
}

const progressSchema = z.object({
  itemType: z.enum(["lesson", "scenario"]),
  itemId: z.string().min(1),
  score: z.number().min(0).max(100).optional(),
  minutes: z.number().min(0).max(60).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = progressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid progress payload" }, { status: 400 });
    }

    const session = await getServerSession(authOptions).catch(() => null);
    const userId = (session?.user as { id?: string } | undefined)?.id;
    if (!userId) {
      return NextResponse.json({ saved: false, mode: "local" });
    }

    if (parsed.data.itemType === "lesson") {
      const lesson = await prisma.lesson.findFirst({
        where: { OR: [{ id: parsed.data.itemId }, { slug: parsed.data.itemId }] },
      });
      if (lesson) {
        await prisma.userProgress.upsert({
          where: { userId_lessonId: { userId, lessonId: lesson.id } },
          update: {
            status: "COMPLETED",
            score: parsed.data.score ?? 85,
            completedAt: new Date(),
          },
          create: {
            userId,
            lessonId: lesson.id,
            status: "COMPLETED",
            score: parsed.data.score ?? 85,
            completedAt: new Date(),
          },
        });
      }
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        totalMinutes: { increment: parsed.data.minutes ?? 3 },
        todayMinutes: { increment: parsed.data.minutes ?? 3 },
        lastActiveDate: new Date().toISOString().slice(0, 10),
      },
    });

    return NextResponse.json({ saved: true });
  } catch (error) {
    console.error("POST /api/progress error:", error);
    return NextResponse.json({ error: "Could not save progress" }, { status: 500 });
  }
}
