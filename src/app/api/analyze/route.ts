import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { fetchAndSyncFullRepository, GitHubApiError } from "@/lib/github";
import { analyzeAndScoreRepository } from "@/lib/ai-analyzer";
import { parseGitHubRepoInput } from "@/lib/security";

const analyzeSchema = z.object({
  repository: z.string().min(3),
  forceRefresh: z.boolean().optional().default(false),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const categorySlug = searchParams.get("category") || undefined;
    const minScore = searchParams.get("minScore") ? Number(searchParams.get("minScore")) : undefined;

    const repos = await prisma.repository.findMany({
      where: {
        analyses: { some: {} },
        ...(categorySlug ? { primaryCategory: { slug: categorySlug } } : {}),
        ...(minScore ? { scores: { some: { overallScore: { gte: minScore } } } } : {}),
      },
      include: {
        primaryCategory: true,
        scores: { orderBy: { calculatedAt: "desc" }, take: 1 },
        analyses: { orderBy: { generatedAt: "desc" }, take: 1 },
      },
      orderBy: { updatedAt: "desc" },
      take: 40,
    });

    return NextResponse.json({ items: repos });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Analiz listesi alınamadı." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = analyzeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Lütfen geçerli bir GitHub depo adı (sahip/depo) veya URL girin." },
        { status: 400 }
      );
    }

    const repoRef = parseGitHubRepoInput(parsed.data.repository);
    if (!repoRef) {
      return NextResponse.json(
        { error: "Geçersiz format. Örnek: vercel/next.js veya https://github.com/vercel/next.js" },
        { status: 400 }
      );
    }

    const synced = await fetchAndSyncFullRepository(
      repoRef.owner,
      repoRef.repo,
      parsed.data.forceRefresh
    );
    const result = await analyzeAndScoreRepository(synced.id, parsed.data.forceRefresh);

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof GitHubApiError) {
      return NextResponse.json(
        { error: err.message, rateLimited: err.rateLimited, resetAt: err.resetAt },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Analiz sırasında bir hata oluştu." },
      { status: 500 }
    );
  }
}
