"use client";

import * as React from "react";
import { Gem, Sparkles, AlertTriangle, AlertCircle } from "lucide-react";
import { Card, Select, Skeleton, EmptyState } from "@/components/ui/primitives";
import { RepoCard } from "@/components/repo-card";
import type { RepositoryDTO } from "@/types/repo";

type GemTab = "underrated" | "low-star-high-potential" | "abandoned";

export default function UnderratedPage() {
  const [tab, setTab] = React.useState<GemTab>("underrated");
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
        const params = new URLSearchParams({ perPage: "12" });
        if (tab === "abandoned") {
          params.set("q", "stars:>2000");
          params.set("onlyAbandoned", "true");
          params.set("sort", "stars");
        } else {
          params.set("preset", tab);
        }
        if (language !== "all") params.set("language", language);

        const res = await fetch(`/api/github/search?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Projeler yüklenemedi.");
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
  }, [tab, language]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Gem className="h-6 w-6 text-emerald-500" />
            Keşfedilmemiş Cevherler
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Az yıldızlı ama aktif ve yüksek potansiyelli depoları keşfedin, terk edilmiş projeleri
            ayıklayın.
          </p>
        </div>

        <Select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="text-xs self-start"
        >
          <option value="all">Tüm Diller</option>
          <option value="TypeScript">TypeScript</option>
          <option value="Python">Python</option>
          <option value="Rust">Rust</option>
          <option value="Go">Go</option>
          <option value="JavaScript">JavaScript</option>
        </Select>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("underrated")}
          className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors ${
            tab === "underrated"
              ? "border-emerald-500/50 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
          }`}
        >
          <Gem className="h-3.5 w-3.5" />
          Keşfedilmemiş Cevherler (80–1.800 Yıldız)
        </button>

        <button
          type="button"
          onClick={() => setTab("low-star-high-potential")}
          className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors ${
            tab === "low-star-high-potential"
              ? "border-emerald-500/50 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Yeni & Yüksek Potansiyelli (50–600 Yıldız)
        </button>

        <button
          type="button"
          onClick={() => setTab("abandoned")}
          className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors ${
            tab === "abandoned"
              ? "border-rose-500/50 bg-rose-500/12 text-rose-600 dark:text-rose-400"
              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          İnaktif / Terk Edilmiş Dedektörü
        </button>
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
          icon={<Gem className="h-6 w-6" />}
          title="Sonuç Bulunamadı"
          description="Farklı bir sekme veya programlama dili seçerek tekrar deneyin."
        />
      ) : null}
    </div>
  );
}
