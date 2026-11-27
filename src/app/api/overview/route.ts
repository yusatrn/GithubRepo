import { NextResponse } from "next/server";
import { prisma, getDefaultUser } from "@/lib/prisma";
import { getRateLimitState } from "@/lib/github";

export async function GET() {
  try {
    const user = await getDefaultUser();

    const [
      totalRepos,
      analyzedReposCount,
      abandonedReposCount,
      savedCount,
      categories,
      recentAnalyzed,
      recentSearches,
      allScores,
      activeJobs,
    ] = await Promise.all([
      prisma.repository.count(),
      prisma.repository.count({ where: { analyses: { some: {} } } }),
      prisma.repository.count({ where: { isAbandoned: true } }),
      prisma.savedProject.count({ where: { userId: user.id } }),
      prisma.category.findMany({
        include: { _count: { select: { repositories: true } } },
        orderBy: { nameTr: "asc" },
      }),
      prisma.repository.findMany({
        where: { analyses: { some: {} } },
        include: {
          primaryCategory: true,
          scores: { orderBy: { calculatedAt: "desc" }, take: 1 },
          analyses: { orderBy: { generatedAt: "desc" }, take: 1 },
        },
        orderBy: { updatedAt: "desc" },
        take: 6,
      }),
      prisma.searchHistory.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.projectScore.findMany({
        orderBy: { calculatedAt: "desc" },
        take: 100,
      }),
      prisma.analysisJob.count({ where: { status: { in: ["PENDING", "PROCESSING"] } } }),
    ]);

    const avgScore =
      allScores.length > 0
        ? Math.round(allScores.reduce((acc, s) => acc + s.overallScore, 0) / allScores.length)
        : 0;

    // Score averages by 6 criteria
    const criteriaAverages =
      allScores.length > 0
        ? [
            {
              kriter: "Kod Kalitesi",
              ortalama: Math.round(
                (allScores.reduce((a, s) => a + s.codeQualityScore, 0) / allScores.length / 20) * 100
              ),
            },
            {
              kriter: "Dokümantasyon",
              ortalama: Math.round(
                (allScores.reduce((a, s) => a + s.documentationScore, 0) / allScores.length / 15) * 100
              ),
            },
            {
              kriter: "Topluluk",
              ortalama: Math.round(
                (allScores.reduce((a, s) => a + s.communityScore, 0) / allScores.length / 15) * 100
              ),
            },
            {
              kriter: "Bakım",
              ortalama: Math.round(
                (allScores.reduce((a, s) => a + s.maintenanceScore, 0) / allScores.length / 15) * 100
              ),
            },
            {
              kriter: "Kullanışlılık",
              ortalama: Math.round(
                (allScores.reduce((a, s) => a + s.usefulnessScore, 0) / allScores.length / 20) * 100
              ),
            },
            {
              kriter: "Güvenilirlik",
              ortalama: Math.round(
                (allScores.reduce((a, s) => a + s.securityReliabilityScore, 0) / allScores.length / 15) * 100
              ),
            },
          ]
        : [];

    const categoryDistribution = categories
      .filter((c) => c._count.repositories > 0)
      .sort((a, b) => b._count.repositories - a._count.repositories)
      .slice(0, 8)
      .map((c) => ({
        slug: c.slug,
        name: c.nameTr,
        count: c._count.repositories,
      }));

    return NextResponse.json({
      kpis: {
        totalRepos,
        analyzedReposCount,
        abandonedReposCount,
        savedCount,
        avgScore,
        activeJobs,
      },
      categoryDistribution,
      criteriaAverages,
      recentAnalyzed,
      recentSearches,
      rateLimit: getRateLimitState(),
      openaiConfigured: Boolean(process.env.OPENAI_API_KEY),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Genel bakış verileri yüklenemedi." },
      { status: 500 }
    );
  }
}
