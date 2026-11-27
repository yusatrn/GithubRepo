import { NextResponse } from "next/server";
import { prisma, getDefaultUser } from "@/lib/prisma";
import { fetchAndSyncFullRepository, GitHubApiError } from "@/lib/github";
import { analyzeAndScoreRepository } from "@/lib/ai-analyzer";

export async function GET(
  req: Request,
  context: { params: Promise<{ owner: string; repo: string }> }
) {
  try {
    const { owner, repo } = await context.params;
    const { searchParams } = new URL(req.url);
    const refresh = searchParams.get("refresh") === "true";
    const autoAnalyze = searchParams.get("analyze") !== "false";

    const synced = await fetchAndSyncFullRepository(owner, repo, refresh);
    const user = await getDefaultUser();

    let latestAnalysis = synced.analyses[0] ?? null;
    let latestScore = synced.scores[0] ?? null;

    if (autoAnalyze && (!latestAnalysis || !latestScore || refresh)) {
      const analyzed = await analyzeAndScoreRepository(synced.id, refresh);
      latestAnalysis = analyzed.analysis;
      latestScore = analyzed.score;
    }

    const [savedEntry, similarProjects, refreshedRepo] = await Promise.all([
      prisma.savedProject.findUnique({
        where: {
          userId_repositoryId: {
            userId: user.id,
            repositoryId: synced.id,
          },
        },
      }),
      prisma.repository.findMany({
        where: {
          id: { not: synced.id },
          OR: [
            ...(synced.primaryCategoryId ? [{ primaryCategoryId: synced.primaryCategoryId }] : []),
            ...(synced.language ? [{ language: synced.language }] : []),
          ],
        },
        include: {
          primaryCategory: true,
          scores: { orderBy: { calculatedAt: "desc" }, take: 1 },
        },
        orderBy: { stars: "desc" },
        take: 4,
      }),
      prisma.repository.findUniqueOrThrow({
        where: { id: synced.id },
        include: { primaryCategory: true },
      }),
    ]);

    return NextResponse.json({
      repository: refreshedRepo,
      analysis: latestAnalysis,
      score: latestScore,
      saved: savedEntry,
      similarProjects,
    });
  } catch (err) {
    if (err instanceof GitHubApiError) {
      return NextResponse.json(
        { error: err.message, rateLimited: err.rateLimited, resetAt: err.resetAt },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Depo detayları alınamadı." },
      { status: 500 }
    );
  }
}
