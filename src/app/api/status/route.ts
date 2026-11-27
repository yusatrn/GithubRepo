import { NextResponse } from "next/server";
import { prisma, ensureBootstrapped } from "@/lib/prisma";
import { getRateLimitState } from "@/lib/github";

export async function GET() {
  try {
    await ensureBootstrapped();

    const [repoCount, analysisCount, savedCount, cacheCount, pendingJobs, avgScoreAgg] =
      await Promise.all([
        prisma.repository.count(),
        prisma.aiAnalysis.count(),
        prisma.savedProject.count(),
        prisma.apiCache.count(),
        prisma.analysisJob.count({ where: { status: { in: ["PENDING", "PROCESSING"] } } }),
        prisma.projectScore.aggregate({ _avg: { overallScore: true } }),
      ]);

    return NextResponse.json({
      github: getRateLimitState(),
      ai: {
        openaiConfigured: Boolean(process.env.OPENAI_API_KEY),
        model: process.env.OPENAI_API_KEY ? process.env.OPENAI_MODEL || "gpt-4o-mini" : "structural-v1",
        modeLabel: process.env.OPENAI_API_KEY
          ? `OpenAI (${process.env.OPENAI_MODEL || "gpt-4o-mini"})`
          : "Yapısal Analiz Motoru (Gerçek GitHub + README)",
      },
      database: {
        connected: true,
        repositories: repoCount,
        analyses: analysisCount,
        savedProjects: savedCount,
        cacheEntries: cacheCount,
        pendingJobs,
        averageScore: Math.round(avgScoreAgg._avg.overallScore ?? 0),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Durum bilgisi alınamadı." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const scope = searchParams.get("scope") || "expired";

    if (scope === "all") {
      const deleted = await prisma.apiCache.deleteMany({});
      return NextResponse.json({
        message: `${deleted.count} önbellek kaydı temizlendi.`,
        deletedCount: deleted.count,
      });
    }

    const deleted = await prisma.apiCache.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
    return NextResponse.json({
      message: `${deleted.count} süresi dolmuş önbellek kaydı temizlendi.`,
      deletedCount: deleted.count,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Önbellek temizlenemedi." },
      { status: 500 }
    );
  }
}
