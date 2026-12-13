import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SEED_SCENARIOS } from "@/lib/content-data";

export async function GET() {
  try {
    const dbScenarios = await prisma.scenario.findMany({
      orderBy: { createdAt: "asc" },
    });
    if (dbScenarios.length > 0) {
      return NextResponse.json({
        scenarios: dbScenarios.map((s) => ({
          id: s.id,
          slug: s.slug,
          title: s.title,
          titleTamil: s.titleTamil,
          level: s.level,
          situationPrompt: s.situationPrompt,
          situationPromptTamil: s.situationPromptTamil,
          interlocutorRole: s.interlocutorRole,
          openerEn: s.openerEn,
          openerTa: s.openerTa,
          sampleResponses: JSON.parse(s.sampleResponsesJson) as string[],
        })),
        source: "db",
      });
    }
  } catch (err) {
    console.warn("GET /api/scenarios fallback:", err);
  }
  return NextResponse.json({ scenarios: SEED_SCENARIOS, source: "seed" });
}
