import { NextResponse } from "next/server";
import { prisma, ensureBootstrapped } from "@/lib/prisma";
import { getCategoryBySlug } from "@/lib/categories";
import { searchGitHubRepositories, GitHubApiError } from "@/lib/github";

export async function GET(req: Request) {
  try {
    await ensureBootstrapped();
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");
    const sub = searchParams.get("sub");
    const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);

    const categories = await prisma.category.findMany({
      include: { _count: { select: { repositories: true } } },
      orderBy: { nameTr: "asc" },
    });

    if (!slug) {
      return NextResponse.json({ categories });
    }

    const catDef = getCategoryBySlug(slug);
    if (!catDef) {
      return NextResponse.json({ error: "Kategori bulunamadı." }, { status: 404 });
    }

    const primaryTopic = catDef.githubTopics[0];
    const subTerm = sub ? ` ${sub.split(/[\s&/]+/)[0]}` : "";

    const searchResult = await searchGitHubRepositories({
      q: `${subTerm.trim() || catDef.keywords[0] || catDef.nameEn}`.trim(),
      topic: primaryTopic,
      minStars: 200,
      sort: "stars",
      includeAbandoned: false,
      page,
      perPage: 12,
    });

    return NextResponse.json({
      categories,
      selectedCategory: catDef,
      selectedSubcategory: sub,
      repositories: searchResult.items,
      totalCount: searchResult.totalCount,
      page: searchResult.page,
      fromCache: searchResult.fromCache,
      rateLimit: searchResult.rateLimit,
    });
  } catch (err) {
    if (err instanceof GitHubApiError) {
      return NextResponse.json(
        { error: err.message, rateLimited: err.rateLimited, resetAt: err.resetAt },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Kategoriler yüklenemedi." },
      { status: 500 }
    );
  }
}
