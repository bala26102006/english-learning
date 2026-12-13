import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

const bodySchema = z.object({
  score: z.number().min(0).max(100).optional(),
  minutes: z.number().min(0).max(60).optional(),
});

export async function POST(
  req: Request,
  context: { params: { id: string } }
) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(body);
    const score = parsed.success ? (parsed.data.score ?? 90) : 90;
    const minutes = parsed.success ? (parsed.data.minutes ?? 4) : 4;

    const session = await getServerSession(authOptions).catch(() => null);
    const userId = (session?.user as { id?: string } | undefined)?.id;
    if (!userId) {
      return NextResponse.json({ completed: true, mode: "local" });
    }

    const lesson = await prisma.lesson.findFirst({
      where: {
        OR: [{ id: context.params.id }, { slug: context.params.id }],
      },
    });
    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
    }

    const progress = await prisma.userProgress.upsert({
      where: { userId_lessonId: { userId, lessonId: lesson.id } },
      update: {
        status: "COMPLETED",
        score: Math.max(score, 0),
        completedAt: new Date(),
      },
      create: {
        userId,
        lessonId: lesson.id,
        status: "COMPLETED",
        score,
        completedAt: new Date(),
      },
    });

    await prisma.user.update({
      where: { id: userId },
      data: {
        totalMinutes: { increment: minutes },
        todayMinutes: { increment: minutes },
        lastActiveDate: new Date().toISOString().slice(0, 10),
      },
    });

    return NextResponse.json({ completed: true, progress });
  } catch (error) {
    console.error("POST /api/lessons/[id]/complete error:", error);
    return NextResponse.json(
      { error: "Could not complete lesson" },
      { status: 500 }
    );
  }
}
