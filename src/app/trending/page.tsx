"use client";

import * as React from "react";
import { Flame, AlertCircle } from "lucide-react";
import { Card, Select, Skeleton, EmptyState } from "@/components/ui/primitives";
import { RepoCard } from "@/components/repo-card";
import type { RepositoryDTO } from "@/types/repo";

const RANGES = [
  { id: "7", label: "Son 7 Gün" },
  { id: "30", label: "Son 30 Gün" },
  { id: "90", label: "Son 90 Gün" },
];

const LANGUAGES = ["all", "TypeScript", "Python", "Rust", "Go", "JavaScript", "C++", "Swift", "Java"];

export default function TrendingPage() {
  const [days, setDays] = React.useState("30");
  const [language, setLanguage] = React.useState("all");
  const [items, setItems] = React.useState<RepositoryDTO[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const createdAfter = new Date(Date.now() - Number(days) * 86400000)
          .toISOString()
          .slice(0, 10);
        const params = new URLSearchParams({
          q: "stars:>50",
          createdAfter,
          sort: "stars",
          perPage: "12",
        });
        if (language !== "all") params.set("language", language);

        const res = await fetch(`/api/github/search?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Trend projeler alınamadı.");
        if (active) setItems(data.items ?? []);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Hata oluştu.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [days, language]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Flame className="h-6 w-6 text-amber-500" />
            Trendler ve Hızlı Büyüyenler
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Yakın zamanda oluşturulup en hızlı yıldız kazanan gerçek GitHub projeleri.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            {RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setDays(r.id)}
                className={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                  days === r.id
                    ? "bg-emerald-600 text-white"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <Select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="text-xs"
          >
            <option value="all">Tüm Diller</option>
            {LANGUAGES.filter((l) => l !== "all").map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {error && (
        <Card className="border-rose-500/30 bg-rose-500/8 p-4 flex items-center gap-2 text-xs text-rose-500">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </Card>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      ) : items.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((repo) => (
            <RepoCard key={repo.id} repo={repo} />
          ))}
        </div>
      ) : !error ? (
        <EmptyState
          icon={<Flame className="h-6 w-6" />}
          title="Bu Aralıkta Trend Depo Bulunamadı"
          description="Zaman aralığını genişleterek veya farklı bir programlama dili seçerek tekrar deneyin."
        />
      ) : null}
    </div>
  );
}
