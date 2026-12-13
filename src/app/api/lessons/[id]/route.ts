import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  context: { params: { id: string } }
) {
  const idOrSlug = context.params.id;
  try {
    const lesson = await prisma.lesson.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
    });
    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
    }
    return NextResponse.json({
      id: lesson.id,
      slug: lesson.slug,
      title: lesson.title,
      titleTamil: lesson.titleTamil,
      difficultyLevel: lesson.difficultyLevel,
      cefrLevel: lesson.cefrLevel,
      isFree: lesson.isFree,
      orderIndex: lesson.orderIndex,
      content: JSON.parse(lesson.contentJson),
    });
  } catch (err) {
    console.error("GET /api/lessons/[id] error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
