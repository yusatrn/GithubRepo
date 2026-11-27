"use client";

import * as React from "react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Sparkles,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Compass,
  Clock,
  Layers,
} from "lucide-react";
import {
  Card,
  Badge,
  Button,
  Input,
  Select,
  Skeleton,
  EmptyState,
} from "@/components/ui/primitives";
import { RepoCard } from "@/components/repo-card";
import type { RepositoryDTO } from "@/types/repo";

const LANGUAGES = [
  "all",
  "TypeScript",
  "Python",
  "JavaScript",
  "Rust",
  "Go",
  "Java",
  "C++",
  "C#",
  "Swift",
  "Kotlin",
  "Dart",
  "PHP",
  "Ruby",
];

const LICENSES = [
  { value: "all", label: "Tüm Lisanslar" },
  { value: "mit", label: "MIT" },
  { value: "apache-2.0", label: "Apache 2.0" },
  { value: "gpl-3.0", label: "GPL 3.0" },
  { value: "bsd-3-clause", label: "BSD 3-Clause" },
  { value: "mpl-2.0", label: "MPL 2.0" },
];

const PRESETS = [
  { id: "", label: "Özel Arama" },
  { id: "beginners", label: "Yeni Başlayanlar" },
  { id: "developers", label: "Geliştiriciler" },
  { id: "startup", label: "Startup Kurmak İçin" },
  { id: "ai-tools", label: "En İyi AI Araçları" },
  { id: "underrated", label: "Keşfedilmemişler" },
  { id: "fast-growing", label: "Hızlı Büyüyenler" },
  { id: "recently-updated", label: "Yeni Güncellenenler" },
  { id: "low-star-high-potential", label: "Az Yıldızlı Yüksek Potansiyel" },
  { id: "commercial", label: "Ticari Kullanıma Uygun" },
];

function DiscoverContent() {
  const searchParams = useSearchParams();
  const [mode, setMode] = React.useState<"natural" | "standard">(
    searchParams.get("mode") === "natural" ? "natural" : "standard"
  );
  const [query, setQuery] = React.useState(searchParams.get("q") || "");
  const [preset, setPreset] = React.useState(searchParams.get("preset") || "");
  const [language, setLanguage] = React.useState("all");
  const [minStars, setMinStars] = React.useState("");
  const [minForks, setMinForks] = React.useState("");
  const [topic, setTopic] = React.useState("");
  const [license, setLicense] = React.useState("all");
  const [updatedRange, setUpdatedRange] = React.useState("any");
  const [abandonedFilter, setAbandonedFilter] = React.useState<"hide" | "all" | "only">("hide");
  const [sort, setSort] = React.useState("stars");
  const [page, setPage] = React.useState(1);
  const [showFilters, setShowFilters] = React.useState(true);

  const [items, setItems] = React.useState<RepositoryDTO[]>([]);
  const [savedIds, setSavedIds] = React.useState<Set<string>>(new Set());
  const [totalCount, setTotalCount] = React.useState(0);
  const [fromCache, setFromCache] = React.useState(false);
  const [parsedIntent, setParsedIntent] = React.useState<{
    intentSummaryTr: string;
    githubQuery: string;
    engine: string;
  } | null>(null);
  const [presetMeta, setPresetMeta] = React.useState<{
    titleTr: string;
    descriptionTr: string;
  } | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/saved")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.items) {
          setSavedIds(new Set(d.items.map((x: { repositoryId: string }) => x.repositoryId)));
        }
      })
      .catch(() => {});
  }, []);

  const executeSearch = React.useCallback(
    async (targetPage = 1) => {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      params.set("mode", mode);
      params.set("page", String(targetPage));
      params.set("perPage", "12");
      params.set("sort", sort);

      if (preset) {
        params.set("preset", preset);
      } else if (query.trim()) {
        params.set("q", query.trim());
      } else {
        params.set("q", "stars:>500");
      }

      if (language !== "all") params.set("language", language);
      if (minStars) params.set("minStars", minStars);
      if (minForks) params.set("minForks", minForks);
      if (topic.trim()) params.set("topic", topic.trim());
      if (license !== "all") params.set("license", license);

      if (updatedRange !== "any") {
        const days = Number(updatedRange);
        const dateStr = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
        params.set("pushedAfter", dateStr);
      }

      if (abandonedFilter === "all") params.set("includeAbandoned", "true");
      if (abandonedFilter === "only") params.set("onlyAbandoned", "true");

      try {
        const res = await fetch(`/api/github/search?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "GitHub araması başarısız oldu.");
        }
        setItems(data.items ?? []);
        setTotalCount(data.totalCount ?? 0);
        setFromCache(Boolean(data.fromCache));
        setParsedIntent(data.parsedIntent ?? null);
        setPresetMeta(data.presetMeta ?? null);
        setPage(targetPage);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu.");
        setItems([]);
      } finally {
        setLoading(false);
      }
    },
    [mode, preset, query, language, minStars, minForks, topic, license, updatedRange, abandonedFilter, sort]
  );

  React.useEffect(() => {
    void executeSearch(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset]);

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPreset("");
    void executeSearch(1);
  }

  const totalPages = Math.max(1, Math.min(80, Math.ceil(totalCount / 12)));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Proje Keşfet</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Gerçek zamanlı GitHub API araması, doğal dil motoru ve akıllı keşif filtreleri.
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 self-start">
          <button
            type="button"
            onClick={() => setMode("natural")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              mode === "natural"
                ? "bg-emerald-600 text-white"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Doğal Dil AI Arama
          </button>
          <button
            type="button"
            onClick={() => setMode("standard")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              mode === "standard"
                ? "bg-emerald-600 text-white"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            Standart GitHub Arama
          </button>
        </div>
      </div>

      {/* Search & Filter Panel */}
      <Card className="p-4 sm:p-5 space-y-4">
        <form onSubmit={handleFormSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                mode === "natural"
                  ? "Örn: İş süreçlerini otomatikleştiren yapay zeka projeleri bul..."
                  : "Örn: nextjs dashboard, rust cli, fastapi..."
              }
              className="pl-9 h-10"
            />
          </div>
          <Button type="submit" className="h-10">
            {mode === "natural" ? <Sparkles className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            Ara
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="h-10"
            onClick={() => setShowFilters(!showFilters)}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filtreler
          </Button>
        </form>

        {/* Smart Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.id || "custom"}
              type="button"
              onClick={() => setPreset(p.id)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                preset === p.id
                  ? "border-emerald-500/50 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                  : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Advanced Filter Grid */}
        {showFilters && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <div>
              <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                Programlama Dili
              </label>
              <Select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full text-xs"
              >
                <option value="all">Tüm Diller</option>
                {LANGUAGES.filter((l) => l !== "all").map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                Min Yıldız
              </label>
              <Input
                type="number"
                min={0}
                placeholder="örn: 200"
                value={minStars}
                onChange={(e) => setMinStars(e.target.value)}
                className="text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                Min Fork
              </label>
              <Input
                type="number"
                min={0}
                placeholder="örn: 20"
                value={minForks}
                onChange={(e) => setMinForks(e.target.value)}
                className="text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                Konu (Topic)
              </label>
              <Input
                placeholder="örn: ai-agent"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                Lisans
              </label>
              <Select
                value={license}
                onChange={(e) => setLicense(e.target.value)}
                className="w-full text-xs"
              >
                {LICENSES.map((lic) => (
                  <option key={lic.value} value={lic.value}>
                    {lic.label}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                Son Güncelleme
              </label>
              <Select
                value={updatedRange}
                onChange={(e) => setUpdatedRange(e.target.value)}
                className="w-full text-xs"
              >
                <option value="any">Herhangi bir zaman</option>
                <option value="7">Son 7 gün</option>
                <option value="30">Son 30 gün</option>
                <option value="90">Son 90 gün</option>
                <option value="365">Son 1 yıl</option>
              </Select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                Sıralama & Bakım
              </label>
              <div className="flex gap-1.5">
                <Select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="w-full text-xs"
                >
                  <option value="stars">Yıldız</option>
                  <option value="updated">Güncelleme</option>
                  <option value="forks">Fork</option>
                  <option value="best-match">Eşleşme</option>
                </Select>
              </div>
            </div>

            <div className="col-span-2 sm:col-span-3 lg:col-span-7 flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[var(--text-muted)]">Terk Edilmiş Depolar:</span>
                {(
                  [
                    { id: "hide", label: "Aktif Projeler" },
                    { id: "all", label: "Tümünü Göster" },
                    { id: "only", label: "Sadece İnaktif / Terk Edilmiş" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAbandonedFilter(opt.id)}
                    className={`rounded-md px-2.5 py-1 text-xs cursor-pointer transition-colors ${
                      abandonedFilter === opt.id
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-medium"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <Button type="button" size="sm" onClick={() => void executeSearch(1)}>
                Filtreleri Uygula
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Intent / Preset Context Banner */}
      {parsedIntent && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-4 py-3 text-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-500 shrink-0" />
            <span className="font-medium text-[var(--text-primary)]">
              {parsedIntent.intentSummaryTr}
            </span>
          </div>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            GitHub Sorgusu: {parsedIntent.githubQuery}
          </span>
        </div>
      )}

      {presetMeta && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-xs">
          <div>
            <span className="font-semibold text-[var(--text-primary)]">{presetMeta.titleTr}: </span>
            <span className="text-[var(--text-secondary)]">{presetMeta.descriptionTr}</span>
          </div>
        </div>
      )}

      {/* Result Metadata */}
      {!loading && !error && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            <Layers className="h-3.5 w-3.5" />
            <span>
              <strong className="font-mono text-[var(--text-primary)]">
                {totalCount.toLocaleString("tr-TR")}
              </strong>{" "}
              eşleşen depo (Sayfa {page}/{totalPages})
            </span>
          </div>
          {fromCache && (
            <Badge variant="default">
              <Clock className="h-3 w-3" />
              Önbellekten sunuldu
            </Badge>
          )}
        </div>
      )}

      {/* Error State */}
      {error && (
        <Card className="border-rose-500/30 bg-rose-500/8 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-rose-600 dark:text-rose-400">
                GitHub API İsteği Tamamlanamadı
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{error}</p>
            </div>
          </div>
        </Card>
      )}

      {/* Grid Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-52" />
          ))}
        </div>
      ) : items.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {items.map((repo) => (
              <RepoCard
                key={repo.id}
                repo={repo}
                isSaved={savedIds.has(repo.id)}
                onAnalyzed={(updated) => {
                  setItems((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
                }}
              />
            ))}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-center gap-3 pt-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => void executeSearch(page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
              Önceki
            </Button>
            <span className="font-mono text-xs text-[var(--text-secondary)]">
              Sayfa {page} / {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => void executeSearch(page + 1)}
            >
              Sonraki
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </>
      ) : !error ? (
        <EmptyState
          icon={<Compass className="h-6 w-6" />}
          title="Eşleşen GitHub Deposu Bulunamadı"
          description="Filtreleri gevşeterek veya farklı anahtar kelimelerle tekrar aramayı deneyin."
        />
      ) : null}
    </div>
  );
}

export default function DiscoverPage() {
  return (
    <Suspense
      fallback={
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-52" />
          ))}
        </div>
      }
    >
      <DiscoverContent />
    </Suspense>
  );
}
