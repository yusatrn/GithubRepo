import { NextResponse } from "next/server";
import { prisma, getDefaultUser } from "@/lib/prisma";
import {
  searchGitHubRepositories,
  getSmartPresetFilters,
  GitHubApiError,
  type SearchFilters,
  type SmartPresetId,
} from "@/lib/github";
import { parseNaturalLanguageQuery } from "@/lib/ai-analyzer";
import type { Prisma } from "@prisma/client";

const VALID_PRESETS = new Set<SmartPresetId>([
  "beginners",
  "developers",
  "startup",
  "ai-tools",
  "underrated",
  "fast-growing",
  "recently-updated",
  "low-star-high-potential",
  "commercial",
]);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const mode = searchParams.get("mode") || "standard"; // "standard" | "natural"
    const presetParam = searchParams.get("preset") as SmartPresetId | null;
    const rawQ = searchParams.get("q") || "";
    const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
    const perPage = Math.min(30, Math.max(1, Number(searchParams.get("perPage") || "12") || 12));

    let parsedIntent = null;
    let presetMeta: { titleTr: string; descriptionTr: string } | null = null;
    let filters: SearchFilters = {
      q: rawQ,
      language: searchParams.get("language") || undefined,
      minStars: searchParams.get("minStars") ? Number(searchParams.get("minStars")) : undefined,
      maxStars: searchParams.get("maxStars") ? Number(searchParams.get("maxStars")) : undefined,
      minForks: searchParams.get("minForks") ? Number(searchParams.get("minForks")) : undefined,
      topic: searchParams.get("topic") || undefined,
      license: searchParams.get("license") || undefined,
      pushedAfter: searchParams.get("pushedAfter") || undefined,
      createdAfter: searchParams.get("createdAfter") || undefined,
      includeAbandoned: searchParams.get("includeAbandoned") === "true",
      onlyAbandoned: searchParams.get("onlyAbandoned") === "true",
      sort: (searchParams.get("sort") as SearchFilters["sort"]) || "stars",
      order: (searchParams.get("order") as SearchFilters["order"]) || "desc",
      page,
      perPage,
    };

    if (presetParam && VALID_PRESETS.has(presetParam)) {
      const preset = getSmartPresetFilters(presetParam);
      presetMeta = { titleTr: preset.titleTr, descriptionTr: preset.descriptionTr };
      filters = {
        ...preset.filters,
        ...(filters.language ? { language: filters.language } : {}),
        ...(filters.license ? { license: filters.license } : {}),
        page,
        perPage,
      };
    } else if (mode === "natural" && rawQ.trim().length > 0) {
      parsedIntent = await parseNaturalLanguageQuery(rawQ);
      filters = {
        ...parsedIntent.filters,
        ...(filters.language ? { language: filters.language } : {}),
        ...(filters.license ? { license: filters.license } : {}),
        page,
        perPage,
      };
    }

    const result = await searchGitHubRepositories(filters);

    // Log meaningful searches to PostgreSQL SearchHistory
    if (rawQ.trim().length > 1 || presetParam) {
      try {
        const user = await getDefaultUser();
        await prisma.searchHistory.create({
          data: {
            userId: user.id,
            query: rawQ.trim() || presetMeta?.titleTr || "Keşif",
            isNaturalLang: mode === "natural",
            parsedIntentJson: parsedIntent
              ? (parsedIntent as unknown as Prisma.InputJsonValue)
              : undefined,
            filtersJson: filters as unknown as Prisma.InputJsonValue,
            resultCount: result.items.length,
          },
        });
      } catch {
        // Non-fatal history write
      }
    }

    return NextResponse.json({
      ...result,
      parsedIntent,
      presetMeta,
    });
  } catch (err) {
    if (err instanceof GitHubApiError) {
      return NextResponse.json(
        {
          error: err.message,
          rateLimited: err.rateLimited,
          resetAt: err.resetAt,
        },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "GitHub araması sırasında bir hata oluştu." },
      { status: 500 }
    );
  }
}
