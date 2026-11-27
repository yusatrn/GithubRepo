"use client";

import * as React from "react";
import { AlertCircle, ChevronRight, Grid2x2 } from "lucide-react";
import { Card, Badge, Skeleton, EmptyState } from "@/components/ui/primitives";
import { CategoryIcon } from "@/components/category-icon";
import { RepoCard } from "@/components/repo-card";
import type { CategoryDTO, RepositoryDTO } from "@/types/repo";

export default function CategoriesPage() {
  const [categories, setCategories] = React.useState<CategoryDTO[]>([]);
  const [selectedSlug, setSelectedSlug] = React.useState<string | null>(null);
  const [selectedSub, setSelectedSub] = React.useState<string | null>(null);
  const [repos, setRepos] = React.useState<RepositoryDTO[]>([]);
  const [loadingCats, setLoadingCats] = React.useState(true);
  const [loadingRepos, setLoadingRepos] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/categories")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.categories) setCategories(d.categories);
      })
      .finally(() => setLoadingCats(false));
  }, []);

  async function selectCategory(slug: string, sub: string | null = null) {
    setSelectedSlug(slug);
    setSelectedSub(sub);
    setLoadingRepos(true);
    setError(null);
    try {
      const params = new URLSearchParams({ slug });
      if (sub) params.set("sub", sub);
      const res = await fetch(`/api/categories?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Kategori depoları alınamadı.");
      setRepos(data.repositories ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Hata oluştu.");
      setRepos([]);
    } finally {
      setLoadingRepos(false);
    }
  }

  const activeCategory = categories.find((c) => c.slug === selectedSlug) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Kategoriler</h1>
        <p className="text-sm text-[var(--text-muted)]">
          18 ana kategori ve alt kategoriler üzerinden gerçek GitHub projelerini keşfedin.
        </p>
      </div>

      {/* 18 Category Cards */}
      {loadingCats ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {categories.map((cat) => {
            const isSelected = cat.slug === selectedSlug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => void selectCategory(cat.slug, null)}
                className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                  isSelected
                    ? "border-emerald-500/60 bg-emerald-500/8 shadow-xs"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-emerald-500/35"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-emerald-500">
                    <CategoryIcon name={cat.icon} className="h-4.5 w-4.5" />
                  </div>
                  <Badge variant="default" className="font-mono text-[11px]">
                    {cat._count?.repositories ?? 0} kayıtlı
                  </Badge>
                </div>
                <h2 className="mt-3 text-sm font-semibold text-[var(--text-primary)] flex items-center justify-between">
                  <span>{cat.nameTr}</span>
                  <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
                </h2>
                <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">
                  {cat.descriptionTr}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Category Subcategories & Live Repos */}
      {activeCategory && (
        <div className="space-y-4 pt-2 border-t border-[var(--border-subtle)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold flex items-center gap-2">
                <CategoryIcon name={activeCategory.icon} className="h-5 w-5 text-emerald-500" />
                {activeCategory.nameTr}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">{activeCategory.descriptionTr}</p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => void selectCategory(activeCategory.slug, null)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  selectedSub === null
                    ? "border-emerald-500/50 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                    : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                }`}
              >
                Tümü
              </button>
              {activeCategory.subcategories.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => void selectCategory(activeCategory.slug, sub)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    selectedSub === sub
                      ? "border-emerald-500/50 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <Card className="border-rose-500/30 bg-rose-500/8 p-4 flex items-center gap-2 text-xs text-rose-500">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </Card>
          )}

          {loadingRepos ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-48" />
              ))}
            </div>
          ) : repos.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {repos.map((r) => (
                <RepoCard key={r.id} repo={r} />
              ))}
            </div>
          ) : !error ? (
            <EmptyState
              icon={<Grid2x2 className="h-6 w-6" />}
              title="Bu Alt Kategoride Sonuç Bulunamadı"
              description="Farklı bir alt kategori seçebilir veya Proje Keşfet sayfasından özel filtre uygulayabilirsiniz."
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
