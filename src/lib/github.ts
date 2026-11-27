import { prisma, ensureBootstrapped } from "@/lib/prisma";
import { classifyRepositoryLocally } from "@/lib/categories";
import { detectAbandonment } from "@/lib/utils";
import type { Prisma } from "@prisma/client";

export interface GitHubRateLimitState {
  limit: number;
  remaining: number;
  resetAt: string | null;
  authenticated: boolean;
  lastCheckedAt: string | null;
}

const rateLimitState: GitHubRateLimitState = {
  limit: 60,
  remaining: 60,
  resetAt: null,
  authenticated: Boolean(process.env.GITHUB_TOKEN),
  lastCheckedAt: null,
};

export function getRateLimitState(): GitHubRateLimitState {
  return {
    ...rateLimitState,
    authenticated: Boolean(process.env.GITHUB_TOKEN),
  };
}

export class GitHubApiError extends Error {
  status: number;
  rateLimited: boolean;
  resetAt: string | null;

  constructor(message: string, status: number, rateLimited = false, resetAt: string | null = null) {
    super(message);
    this.name = "GitHubApiError";
    this.status = status;
    this.rateLimited = rateLimited;
    this.resetAt = resetAt;
  }
}

export interface GitHubRawRepo {
  id: number;
  full_name: string;
  name: string;
  owner: {
    login: string;
    avatar_url?: string;
  };
  description: string | null;
  homepage: string | null;
  html_url: string;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  watchers_count: number;
  subscribers_count?: number;
  license?: { spdx_id?: string; name?: string } | null;
  topics?: string[];
  default_branch?: string;
  size?: number;
  archived?: boolean;
  fork?: boolean;
  has_wiki?: boolean;
  has_issues?: boolean;
  has_pages?: boolean;
  created_at: string;
  updated_at: string;
  pushed_at: string;
}

export interface SearchFilters {
  q?: string;
  language?: string;
  minStars?: number;
  maxStars?: number;
  minForks?: number;
  topic?: string;
  license?: string;
  pushedAfter?: string; // ISO date YYYY-MM-DD
  createdAfter?: string; // ISO date YYYY-MM-DD
  includeAbandoned?: boolean;
  onlyAbandoned?: boolean;
  sort?: "stars" | "forks" | "updated" | "help-wanted-issues" | "best-match";
  order?: "desc" | "asc";
  page?: number;
  perPage?: number;
}

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "RepoZeka-Discovery-Platform/1.0",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

function updateRateLimitFromHeaders(headers: Headers) {
  const limit = headers.get("x-ratelimit-limit");
  const remaining = headers.get("x-ratelimit-remaining");
  const reset = headers.get("x-ratelimit-reset");

  if (limit) rateLimitState.limit = Number(limit);
  if (remaining) rateLimitState.remaining = Number(remaining);
  if (reset) rateLimitState.resetAt = new Date(Number(reset) * 1000).toISOString();
  rateLimitState.lastCheckedAt = new Date().toISOString();
}

async function getCached<T>(key: string): Promise<T | null> {
  try {
    const entry = await prisma.apiCache.findUnique({ where: { key } });
    if (!entry) return null;
    if (entry.expiresAt.getTime() < Date.now()) {
      await prisma.apiCache.delete({ where: { key } }).catch(() => {});
      return null;
    }
    return entry.valueJson as T;
  } catch {
    return null;
  }
}

async function setCached(key: string, value: unknown, ttlMinutes: number): Promise<void> {
  try {
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);
    await prisma.apiCache.upsert({
      where: { key },
      update: { valueJson: value as Prisma.InputJsonValue, expiresAt },
      create: { key, valueJson: value as Prisma.InputJsonValue, expiresAt },
    });
  } catch {
    // Non-fatal cache write error
  }
}

export async function githubFetchJson<T>(
  url: string,
  cacheKey?: string,
  ttlMinutes = 15
): Promise<{ data: T; fromCache: boolean }> {
  if (cacheKey) {
    const cached = await getCached<T>(cacheKey);
    if (cached !== null) {
      return { data: cached, fromCache: true };
    }
  }

  const res = await fetch(url, {
    headers: buildHeaders(),
    cache: "no-store",
  });

  updateRateLimitFromHeaders(res.headers);

  if (res.status === 403 || res.status === 429) {
    const resetHeader = res.headers.get("x-ratelimit-reset");
    const resetAt = resetHeader ? new Date(Number(resetHeader) * 1000).toISOString() : null;
    throw new GitHubApiError(
      "GitHub API istek limitine ulaşıldı. Daha yüksek limit için .env dosyasına GITHUB_TOKEN ekleyebilir veya kısa süre sonra tekrar deneyebilirsiniz.",
      res.status,
      true,
      resetAt
    );
  }

  if (res.status === 404) {
    throw new GitHubApiError("İstenen GitHub deposu bulunamadı.", 404, false);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new GitHubApiError(
      `GitHub API hatası (${res.status}): ${text.slice(0, 180) || res.statusText}`,
      res.status,
      false
    );
  }

  const data = (await res.json()) as T;
  if (cacheKey) {
    await setCached(cacheKey, data, ttlMinutes);
  }
  return { data, fromCache: false };
}

/**
 * GitHub GraphQL API helper (active when GITHUB_TOKEN is configured).
 */
export async function githubGraphqlQuery<T>(
  query: string,
  variables: Record<string, unknown>,
  cacheKey?: string,
  ttlMinutes = 20
): Promise<T | null> {
  if (!process.env.GITHUB_TOKEN) return null;

  if (cacheKey) {
    const cached = await getCached<T>(cacheKey);
    if (cached !== null) return cached;
  }

  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      ...buildHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });

  updateRateLimitFromHeaders(res.headers);
  if (!res.ok) return null;

  const json = (await res.json()) as { data?: T; errors?: unknown[] };
  if (!json.data || json.errors?.length) return null;

  if (cacheKey) {
    await setCached(cacheKey, json.data, ttlMinutes);
  }
  return json.data;
}

export function buildGitHubSearchQuery(filters: SearchFilters): string {
  const parts: string[] = [];
  const rawQuery = (filters.q ?? "").trim();

  if (rawQuery) {
    parts.push(rawQuery);
  } else {
    parts.push("stars:>50");
  }

  if (filters.language && filters.language !== "all") {
    parts.push(`language:${filters.language.includes(" ") ? `"${filters.language}"` : filters.language}`);
  }

  if (filters.minStars !== undefined && filters.maxStars !== undefined) {
    parts.push(`stars:${filters.minStars}..${filters.maxStars}`);
  } else if (filters.minStars !== undefined && filters.minStars > 0) {
    parts.push(`stars:>=${filters.minStars}`);
  } else if (filters.maxStars !== undefined && filters.maxStars > 0) {
    parts.push(`stars:<=${filters.maxStars}`);
  }

  if (filters.minForks !== undefined && filters.minForks > 0) {
    parts.push(`forks:>=${filters.minForks}`);
  }

  if (filters.topic) {
    parts.push(`topic:${filters.topic.toLowerCase().trim()}`);
  }

  if (filters.license && filters.license !== "all") {
    parts.push(`license:${filters.license.toLowerCase()}`);
  }

  if (filters.pushedAfter) {
    parts.push(`pushed:>=${filters.pushedAfter}`);
  }

  if (filters.createdAfter) {
    parts.push(`created:>=${filters.createdAfter}`);
  }

  if (filters.onlyAbandoned) {
    const oneYearAgo = new Date(Date.now() - 400 * 86400000).toISOString().slice(0, 10);
    parts.push(`pushed:<=${oneYearAgo}`);
  } else if (filters.includeAbandoned === false) {
    parts.push("archived:false");
  }

  return parts.join(" ");
}

export async function upsertRepositoryFromGitHub(
  raw: GitHubRawRepo,
  extra?: {
    readmeContent?: string | null;
    languagesJson?: Record<string, number> | null;
    contributorsCount?: number | null;
  }
) {
  await ensureBootstrapped();

  const abandonment = detectAbandonment({
    isArchived: Boolean(raw.archived),
    pushedAtGithub: raw.pushed_at,
    openIssues: raw.open_issues_count ?? 0,
    stars: raw.stargazers_count ?? 0,
  });

  const classification = classifyRepositoryLocally({
    name: raw.name,
    description: raw.description,
    topics: raw.topics ?? [],
    language: raw.language,
    readmeExcerpt: extra?.readmeContent ?? undefined,
  });

  const category = await prisma.category.findUnique({
    where: { slug: classification.categorySlug },
  });

  const licenseName =
    raw.license?.spdx_id && raw.license.spdx_id !== "NOASSERTION"
      ? raw.license.spdx_id
      : raw.license?.name ?? null;

  return prisma.repository.upsert({
    where: { githubId: raw.id },
    update: {
      fullName: raw.full_name,
      owner: raw.owner.login,
      name: raw.name,
      ownerAvatarUrl: raw.owner.avatar_url ?? null,
      description: raw.description,
      homepageUrl: raw.homepage || null,
      htmlUrl: raw.html_url,
      language: raw.language,
      stars: raw.stargazers_count ?? 0,
      forks: raw.forks_count ?? 0,
      openIssues: raw.open_issues_count ?? 0,
      watchers: raw.subscribers_count ?? raw.watchers_count ?? 0,
      license: licenseName,
      topics: raw.topics ?? [],
      defaultBranch: raw.default_branch ?? "main",
      sizeKb: raw.size ?? 0,
      isArchived: Boolean(raw.archived),
      isFork: Boolean(raw.fork),
      hasWiki: Boolean(raw.has_wiki),
      hasIssues: Boolean(raw.has_issues),
      hasPages: Boolean(raw.has_pages),
      createdAtGithub: new Date(raw.created_at),
      updatedAtGithub: new Date(raw.updated_at),
      pushedAtGithub: new Date(raw.pushed_at),
      lastSyncedAt: new Date(),
      isAbandoned: abandonment.isAbandoned,
      abandonmentReason: abandonment.reason,
      ...(extra?.readmeContent !== undefined
        ? { readmeContent: extra.readmeContent, readmeFetchedAt: new Date() }
        : {}),
      ...(extra?.languagesJson !== undefined
        ? { languagesJson: extra.languagesJson as Prisma.InputJsonValue }
        : {}),
      ...(extra?.contributorsCount !== undefined
        ? { contributorsCount: extra.contributorsCount }
        : {}),
    },
    create: {
      githubId: raw.id,
      fullName: raw.full_name,
      owner: raw.owner.login,
      name: raw.name,
      ownerAvatarUrl: raw.owner.avatar_url ?? null,
      description: raw.description,
      homepageUrl: raw.homepage || null,
      htmlUrl: raw.html_url,
      language: raw.language,
      languagesJson: (extra?.languagesJson ?? undefined) as Prisma.InputJsonValue | undefined,
      stars: raw.stargazers_count ?? 0,
      forks: raw.forks_count ?? 0,
      openIssues: raw.open_issues_count ?? 0,
      watchers: raw.subscribers_count ?? raw.watchers_count ?? 0,
      contributorsCount: extra?.contributorsCount ?? null,
      license: licenseName,
      topics: raw.topics ?? [],
      defaultBranch: raw.default_branch ?? "main",
      sizeKb: raw.size ?? 0,
      isArchived: Boolean(raw.archived),
      isFork: Boolean(raw.fork),
      hasWiki: Boolean(raw.has_wiki),
      hasIssues: Boolean(raw.has_issues),
      hasPages: Boolean(raw.has_pages),
      readmeContent: extra?.readmeContent ?? null,
      readmeFetchedAt: extra?.readmeContent !== undefined ? new Date() : null,
      createdAtGithub: new Date(raw.created_at),
      updatedAtGithub: new Date(raw.updated_at),
      pushedAtGithub: new Date(raw.pushed_at),
      lastSyncedAt: new Date(),
      isAbandoned: abandonment.isAbandoned,
      abandonmentReason: abandonment.reason,
      primaryCategoryId: category?.id ?? null,
      subCategory: classification.subCategory,
      secondaryTags: classification.secondaryTags,
    },
    include: {
      primaryCategory: true,
      scores: { orderBy: { calculatedAt: "desc" }, take: 1 },
      analyses: { orderBy: { generatedAt: "desc" }, take: 1 },
    },
  });
}

export async function searchGitHubRepositories(filters: SearchFilters) {
  const query = buildGitHubSearchQuery(filters);
  const page = Math.max(1, filters.page ?? 1);
  const perPage = Math.min(30, Math.max(1, filters.perPage ?? 12));
  const sort = filters.sort && filters.sort !== "best-match" ? filters.sort : undefined;
  const order = filters.order ?? "desc";

  const params = new URLSearchParams({
    q: query,
    page: String(page),
    per_page: String(perPage),
    order,
  });
  if (sort) params.set("sort", sort);

  const url = `https://api.github.com/search/repositories?${params.toString()}`;
  const cacheKey = `gh:search:${params.toString()}`;

  const { data, fromCache } = await githubFetchJson<{
    total_count: number;
    incomplete_results: boolean;
    items: GitHubRawRepo[];
  }>(url, cacheKey, 15);

  const synced = await Promise.all(
    data.items.map((item) => upsertRepositoryFromGitHub(item))
  );

  return {
    totalCount: Math.min(data.total_count, 1000), // GitHub search API caps at 1000 accessible items
    rawTotalCount: data.total_count,
    page,
    perPage,
    queryUsed: query,
    fromCache,
    items: synced,
    rateLimit: getRateLimitState(),
  };
}

export async function fetchRepositoryReadme(owner: string, repo: string): Promise<string | null> {
  const cacheKey = `gh:readme:${owner.toLowerCase()}/${repo.toLowerCase()}`;
  const cached = await getCached<{ content: string | null }>(cacheKey);
  if (cached !== null) return cached.content;

  try {
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, {
      headers: {
        ...buildHeaders(),
        Accept: "application/vnd.github.raw+json",
      },
      cache: "no-store",
    });
    updateRateLimitFromHeaders(res.headers);
    if (!res.ok) {
      await setCached(cacheKey, { content: null }, 30);
      return null;
    }
    const text = await res.text();
    const capped = text.slice(0, 60000);
    await setCached(cacheKey, { content: capped }, 60);
    return capped;
  } catch {
    return null;
  }
}

export async function fetchRepositoryLanguages(
  owner: string,
  repo: string
): Promise<Record<string, number> | null> {
  try {
    const { data } = await githubFetchJson<Record<string, number>>(
      `https://api.github.com/repos/${owner}/${repo}/languages`,
      `gh:langs:${owner.toLowerCase()}/${repo.toLowerCase()}`,
      60
    );
    return data;
  } catch {
    return null;
  }
}

export async function fetchContributorsCount(owner: string, repo: string): Promise<number | null> {
  const cacheKey = `gh:contrib:${owner.toLowerCase()}/${repo.toLowerCase()}`;
  const cached = await getCached<{ count: number | null }>(cacheKey);
  if (cached !== null) return cached.count;

  try {
    const res = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contributors?per_page=1&anon=true`,
      { headers: buildHeaders(), cache: "no-store" }
    );
    updateRateLimitFromHeaders(res.headers);
    if (!res.ok) return null;

    const link = res.headers.get("link");
    let count: number | null = null;
    if (link) {
      const match = link.match(/&page=(\d+)>;\s*rel="last"/);
      if (match) count = Number(match[1]);
    }
    if (count === null) {
      const arr = (await res.json().catch(() => [])) as unknown[];
      count = Array.isArray(arr) ? arr.length : null;
    }

    await setCached(cacheKey, { count }, 120);
    return count;
  } catch {
    return null;
  }
}

export async function fetchAndSyncFullRepository(owner: string, repo: string, forceRefresh = false) {
  const fullName = `${owner}/${repo}`;

  if (!forceRefresh) {
    const existing = await prisma.repository.findFirst({
      where: { fullName: { equals: fullName, mode: "insensitive" } },
      include: {
        primaryCategory: true,
        scores: { orderBy: { calculatedAt: "desc" }, take: 1 },
        analyses: { orderBy: { generatedAt: "desc" }, take: 1 },
      },
    });
    const freshThreshold = Date.now() - 30 * 60 * 1000;
    if (existing && existing.readmeContent !== null && existing.lastSyncedAt.getTime() > freshThreshold) {
      return existing;
    }
  }

  const { data: raw } = await githubFetchJson<GitHubRawRepo>(
    `https://api.github.com/repos/${owner}/${repo}`,
    forceRefresh ? undefined : `gh:repo:${fullName.toLowerCase()}`,
    30
  );

  const [readmeContent, languagesJson, contributorsCount] = await Promise.all([
    fetchRepositoryReadme(raw.owner.login, raw.name),
    fetchRepositoryLanguages(raw.owner.login, raw.name),
    fetchContributorsCount(raw.owner.login, raw.name),
  ]);

  return upsertRepositoryFromGitHub(raw, {
    readmeContent,
    languagesJson,
    contributorsCount,
  });
}

export type SmartPresetId =
  | "beginners"
  | "developers"
  | "startup"
  | "ai-tools"
  | "underrated"
  | "fast-growing"
  | "recently-updated"
  | "low-star-high-potential"
  | "commercial";

export function getSmartPresetFilters(preset: SmartPresetId): {
  titleTr: string;
  descriptionTr: string;
  filters: SearchFilters;
} {
  const daysAgo = (days: number) =>
    new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);

  switch (preset) {
    case "beginners":
      return {
        titleTr: "Yeni Başlayanlar İçin En İyiler",
        descriptionTr: "Öğretici, iyi dokümante edilmiş ve katkıya açık projeler.",
        filters: {
          q: "topic:good-first-issue OR topic:beginner-friendly OR topic:education",
          minStars: 300,
          pushedAfter: daysAgo(180),
          sort: "stars",
          includeAbandoned: false,
        },
      };
    case "developers":
      return {
        titleTr: "Geliştiriciler İçin En İyiler",
        descriptionTr: "Günlük geliştirme hızını artıran CLI, SDK ve üretkenlik araçları.",
        filters: {
          q: "topic:developer-tools OR topic:cli OR topic:devtools",
          minStars: 1500,
          pushedAfter: daysAgo(90),
          sort: "stars",
          includeAbandoned: false,
        },
      };
    case "startup":
      return {
        titleTr: "Startup Kurmak İçin En İyiler",
        descriptionTr: "Hızlı ürünleştirmeye uygun SaaS altyapıları ve iş uygulamaları.",
        filters: {
          q: "topic:saas OR topic:self-hosted OR topic:boilerplate",
          minStars: 500,
          pushedAfter: daysAgo(120),
          sort: "stars",
          includeAbandoned: false,
        },
      };
    case "ai-tools":
      return {
        titleTr: "En İyi Yapay Zeka Araçları",
        descriptionTr: "Aktif geliştirilen LLM, ajan ve otomasyon projeleri.",
        filters: {
          q: "topic:ai OR topic:llm OR topic:ai-agent",
          minStars: 1000,
          pushedAfter: daysAgo(60),
          sort: "stars",
          includeAbandoned: false,
        },
      };
    case "underrated":
      return {
        titleTr: "Keşfedilmemiş Cevherler",
        descriptionTr: "Yüksek kalite ve aktif bakım gösteren, henüz geniş kitlelere ulaşmamış depolar.",
        filters: {
          q: "stars:80..1800",
          pushedAfter: daysAgo(45),
          createdAfter: daysAgo(540),
          sort: "updated",
          includeAbandoned: false,
        },
      };
    case "fast-growing":
      return {
        titleTr: "Hızlı Büyüyen Projeler",
        descriptionTr: "Son 90 günde oluşturulup hızla yıldız toplayan yükselen projeler.",
        filters: {
          q: "stars:>200",
          createdAfter: daysAgo(90),
          sort: "stars",
          includeAbandoned: false,
        },
      };
    case "recently-updated":
      return {
        titleTr: "Yakın Zamanda Güncellenenler",
        descriptionTr: "Son 7 gün içinde aktif geliştirme alan yüksek yıldızlı projeler.",
        filters: {
          q: "stars:>2000",
          pushedAfter: daysAgo(7),
          sort: "updated",
          includeAbandoned: false,
        },
      };
    case "low-star-high-potential":
      return {
        titleTr: "Az Yıldızlı, Yüksek Potansiyelli",
        descriptionTr: "50–600 yıldız aralığında, son 30 günde aktif geliştirilen umut vadeden projeler.",
        filters: {
          q: "stars:50..600 forks:>=10",
          pushedAfter: daysAgo(30),
          createdAfter: daysAgo(365),
          sort: "updated",
          includeAbandoned: false,
        },
      };
    case "commercial":
      return {
        titleTr: "Ticari Ürün Geliştirmeye Uygun",
        descriptionTr: "MIT veya Apache-2.0 lisanslı, ticari kullanıma açık güçlü projeler.",
        filters: {
          q: "(license:mit OR license:apache-2.0) (topic:saas OR topic:api OR topic:framework)",
          minStars: 1000,
          pushedAfter: daysAgo(120),
          sort: "stars",
          includeAbandoned: false,
        },
      };
  }
}
