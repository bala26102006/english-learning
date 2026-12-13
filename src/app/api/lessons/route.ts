import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SEED_LESSONS } from "@/lib/content-data";

export async function GET() {
  try {
    const dbLessons = await prisma.lesson.findMany({
      orderBy: { orderIndex: "asc" },
    });
    if (dbLessons.length > 0) {
      return NextResponse.json({
        lessons: dbLessons.map((l) => ({
          id: l.id,
          slug: l.slug,
          title: l.title,
          titleTamil: l.titleTamil,
          difficultyLevel: l.difficultyLevel,
          cefrLevel: l.cefrLevel,
          isFree: l.isFree,
          orderIndex: l.orderIndex,
          content: JSON.parse(l.contentJson),
        })),
        source: "db",
      });
    }
  } catch (err) {
    console.warn("GET /api/lessons fallback:", err);
  }
  return NextResponse.json({ lessons: SEED_LESSONS, source: "seed" });
}
