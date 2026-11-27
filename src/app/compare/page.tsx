"use client";

import * as React from "react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  GitCompareArrows,
  Plus,
  Trash2,
  Loader2,
  AlertCircle,
  Star,
  GitFork,
  Scale,
} from "lucide-react";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  Legend,
  Tooltip,
} from "recharts";
import { Card, Badge, Button, Input, Skeleton, EmptyState } from "@/components/ui/primitives";
import { ScoreRing } from "@/components/score-ring";
import { formatCompactNumber, formatRelativeDateTr } from "@/lib/utils";
import type { RepositoryDTO } from "@/types/repo";

interface ComparisonDTO {
  id: string;
  title: string;
  createdAt: string;
  items: {
    id: string;
    position: number;
    repository: RepositoryDTO;
  }[];
}

const CHART_COLORS = ["#10b981", "#0ea5e9", "#f59e0b", "#f43f5e"];

function CompareContent() {
  const searchParams = useSearchParams();
  const initialAdd = searchParams.get("add") || "";

  const [inputs, setInputs] = React.useState<string[]>([
    initialAdd || "",
    "",
  ]);
  const [comparisons, setComparisons] = React.useState<ComparisonDTO[]>([]);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const loadComparisons = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/comparisons");
      if (res.ok) {
        const d = await res.json();
        const list: ComparisonDTO[] = d.items ?? [];
        setComparisons(list);
        if (list.length > 0 && !activeId) {
          setActiveId(list[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [activeId]);

  React.useEffect(() => {
    void loadComparisons();
  }, [loadComparisons]);

  async function handleCompare(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = inputs.map((s) => s.trim()).filter(Boolean);
    if (cleaned.length < 2) {
      setError("Karşılaştırma için en az 2 GitHub deposu girmelisiniz.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/comparisons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repositories: cleaned }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Karşılaştırma oluşturulamadı.");

      const created: ComparisonDTO = data.comparison;
      setComparisons((prev) => [created, ...prev]);
      setActiveId(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Karşılaştırma hatası.");
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteComparison(id: string) {
    await fetch(`/api/comparisons?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setComparisons((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (activeId === id) {
        setActiveId(remaining[0]?.id ?? null);
      }
      return remaining;
    });
  }

  const activeComparison = comparisons.find((c) => c.id === activeId) ?? comparisons[0] ?? null;

  // Build radar chart data for active comparison
  const radarData = React.useMemo(() => {
    if (!activeComparison) return [];
    const criteria = [
      { key: "codeQualityScore", label: "Kod Kalitesi", max: 20 },
      { key: "documentationScore", label: "Dokümantasyon", max: 15 },
      { key: "communityScore", label: "Topluluk", max: 15 },
      { key: "maintenanceScore", label: "Bakım", max: 15 },
      { key: "usefulnessScore", label: "Kullanışlılık", max: 20 },
      { key: "securityReliabilityScore", label: "Güvenilirlik", max: 15 },
    ] as const;

    return criteria.map((crit) => {
      const row: Record<string, string | number> = { kriter: crit.label };
      for (const item of activeComparison.items) {
        const s = item.repository.scores?.[0];
        const rawVal = s ? s[crit.key] : 0;
        row[item.repository.name] = Math.round((rawVal / crit.max) * 100);
      }
      return row;
    });
  }, [activeComparison]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <GitCompareArrows className="h-6 w-6 text-emerald-500" />
          Proje Karşılaştır
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          2 ila 4 GitHub deposunu ölçülebilir metrikler, 6 kriterli puan grafiği ve yapay zeka
          değerlendirmeleri üzerinden yan yana karşılaştırın.
        </p>
      </div>

      {/* Create Comparison Form */}
      <Card className="p-5 space-y-4">
        <form onSubmit={handleCompare} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {inputs.map((val, idx) => (
              <div key={idx} className="flex gap-1.5">
                <Input
                  value={val}
                  onChange={(e) => {
                    const next = [...inputs];
                    next[idx] = e.target.value;
                    setInputs(next);
                  }}
                  placeholder={`Depo ${idx + 1} (örn: vercel/next.js)`}
                  className="font-mono text-xs"
                />
                {inputs.length > 2 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setInputs(inputs.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4 text-rose-500" />
                  </Button>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {inputs.length < 4 ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setInputs([...inputs, ""])}
              >
                <Plus className="h-4 w-4" />
                Depo Ekle (Maks. 4)
              </Button>
            ) : (
              <span className="text-xs text-[var(--text-muted)]">Maksimum 4 depo seçildi.</span>
            )}

            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analiz ve Karşılaştırma Yapılıyor...
                </>
              ) : (
                <>
                  <GitCompareArrows className="h-4 w-4" />
                  Karşılaştır
                </>
              )}
            </Button>
          </div>
        </form>

        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/8 p-3 text-xs text-rose-500">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </Card>

      {/* Saved Comparison Tabs */}
      {comparisons.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {comparisons.map((comp) => (
            <div
              key={comp.id}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                activeComparison?.id === comp.id
                  ? "border-emerald-500/50 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveId(comp.id)}
                className="cursor-pointer"
              >
                {comp.title}
              </button>
              <button
                type="button"
                onClick={() => void deleteComparison(comp.id)}
                className="ml-1 opacity-60 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                title="Karşılaştırmayı sil"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Active Comparison View */}
      {loading ? (
        <Skeleton className="h-80" />
      ) : activeComparison ? (
        <div className="space-y-6">
          {/* Radar Chart */}
          <Card className="p-6">
            <h2 className="text-sm font-semibold mb-1">
              6 Kriterli Karşılaştırma Grafiği (%)
            </h2>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              {activeComparison.title} · {formatRelativeDateTr(activeComparison.createdAt)}
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="var(--border-subtle)" />
                  <PolarAngleAxis
                    dataKey="kriter"
                    tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                  />
                  {activeComparison.items.map((item, idx) => (
                    <Radar
                      key={item.id}
                      name={item.repository.name}
                      dataKey={item.repository.name}
                      stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                      fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      fillOpacity={0.16}
                    />
                  ))}
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Side-by-Side Matrix */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {activeComparison.items.map(({ repository: repo }) => {
              const score = repo.scores?.[0];
              const analysis = repo.analyses?.[0];
              return (
                <Card key={repo.id} className="p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/project/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}`}
                          className="font-semibold text-sm hover:text-emerald-500 transition-colors break-all"
                        >
                          {repo.fullName}
                        </Link>
                        {repo.primaryCategory && (
                          <div className="mt-1">
                            <Badge variant="emerald">{repo.primaryCategory.nameTr}</Badge>
                          </div>
                        )}
                      </div>
                      {score && <ScoreRing score={score.overallScore} size={62} strokeWidth={5} showLabel={false} />}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg bg-[var(--bg-elevated)] p-2">
                        <span className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                          <Star className="h-3 w-3 text-amber-500" /> Yıldız
                        </span>
                        <span className="font-mono font-bold">{formatCompactNumber(repo.stars)}</span>
                      </div>
                      <div className="rounded-lg bg-[var(--bg-elevated)] p-2">
                        <span className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                          <GitFork className="h-3 w-3" /> Fork
                        </span>
                        <span className="font-mono font-bold">{formatCompactNumber(repo.forks)}</span>
                      </div>
                      <div className="rounded-lg bg-[var(--bg-elevated)] p-2">
                        <span className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                          <Scale className="h-3 w-3" /> Lisans
                        </span>
                        <span className="font-mono font-semibold truncate block">
                          {repo.license || "Yok"}
                        </span>
                      </div>
                      <div className="rounded-lg bg-[var(--bg-elevated)] p-2">
                        <span className="text-[10px] text-[var(--text-muted)] block">Kurulum</span>
                        <span className="font-semibold">
                          {analysis?.installationDifficulty || "—"}
                        </span>
                      </div>
                    </div>

                    {analysis && (
                      <div className="space-y-2.5 pt-2 border-t border-[var(--border-subtle)] text-xs">
                        <div>
                          <span className="font-semibold text-emerald-500 block mb-1">
                            Öne Çıkan Artılar
                          </span>
                          <ul className="space-y-1 text-[var(--text-secondary)]">
                            {analysis.advantages.slice(0, 2).map((a, i) => (
                              <li key={i}>• {a}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <span className="font-semibold text-amber-500 block mb-1">
                            Dikkat Edilmesi Gerekenler
                          </span>
                          <ul className="space-y-1 text-[var(--text-secondary)]">
                            {analysis.disadvantages.slice(0, 2).map((d, i) => (
                              <li key={i}>• {d}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>

                  <Link
                    href={`/project/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}`}
                  >
                    <Button variant="secondary" size="sm" className="w-full">
                      Detaylı İncele
                    </Button>
                  </Link>
                </Card>
              );
            })}
          </div>
        </div>
      ) : (
        <EmptyState
          icon={<GitCompareArrows className="h-6 w-6" />}
          title="Henüz Karşılaştırma Oluşturulmadı"
          description="Yukarıdaki kutulara 2 veya daha fazla GitHub deposu (ör. fastapi/fastapi ve django/django) yazarak karşılaştırma başlatabilirsiniz."
        />
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <CompareContent />
    </Suspense>
  );
}
