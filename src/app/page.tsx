"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Database,
  Award,
  Bookmark,
  Search,
  ArrowRight,
  Flame,
  Gem,
  Rocket,
  GraduationCap,
  Terminal,
  BrainCircuit,
  Briefcase,
  History,
  AlertTriangle,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
} from "recharts";
import { Card, Badge, Button, Skeleton } from "@/components/ui/primitives";
import { RepoCard } from "@/components/repo-card";
import { formatRelativeDateTr } from "@/lib/utils";
import type { RepositoryDTO } from "@/types/repo";

const EXAMPLE_NL_QUERIES = [
  "İş süreçlerini otomatikleştiren yapay zeka projeleri bul",
  "Yeni başlayanlar için faydalı Python projeleri bul",
  "Pahalı SaaS ürünlerine açık kaynak alternatifler bul",
  "Startup kurmama yardımcı olacak projeler bul",
  "Keşfedilmemiş yapay zeka ajanları bul",
];

const SMART_SHORTCUTS = [
  { id: "ai-tools", label: "En İyi AI Araçları", icon: BrainCircuit },
  { id: "startup", label: "Startup Kurmak İçin", icon: Rocket },
  { id: "beginners", label: "Yeni Başlayanlar İçin", icon: GraduationCap },
  { id: "developers", label: "Geliştiriciler İçin", icon: Terminal },
  { id: "fast-growing", label: "Hızlı Büyüyenler", icon: Flame },
  { id: "low-star-high-potential", label: "Az Yıldızlı Yüksek Potansiyel", icon: Gem },
  { id: "commercial", label: "Ticari Kullanıma Uygun", icon: Briefcase },
];

interface OverviewData {
  kpis: {
    totalRepos: number;
    analyzedReposCount: number;
    abandonedReposCount: number;
    savedCount: number;
    avgScore: number;
    activeJobs: number;
  };
  categoryDistribution: { slug: string; name: string; count: number }[];
  criteriaAverages: { kriter: string; ortalama: number }[];
  recentAnalyzed: RepositoryDTO[];
  recentSearches: {
    id: string;
    query: string;
    isNaturalLang: boolean;
    resultCount: number;
    createdAt: string;
  }[];
  openaiConfigured: boolean;
}

export default function OverviewPage() {
  const router = useRouter();
  const [data, setData] = React.useState<OverviewData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [nlQuery, setNlQuery] = React.useState("");

  React.useEffect(() => {
    fetch("/api/overview")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nlQuery.trim()) return;
    router.push(`/discover?mode=natural&q=${encodeURIComponent(nlQuery.trim())}`);
  }

  return (
    <div className="space-y-8">
      {/* Hero Natural-Language Search Section */}
      <Card className="relative overflow-hidden p-6 sm:p-8 bg-gradient-to-br from-[var(--bg-surface)] via-[var(--bg-surface)] to-emerald-500/[0.04]">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Badge variant="emerald">
              <Sparkles className="h-3 w-3" />
              Gerçek Zamanlı GitHub Zekası
            </Badge>
            <Badge variant="default">
              {data?.openaiConfigured
                ? "OpenAI Analiz Motoru Aktif"
                : "Yapısal README & Metrik Motoru Aktif"}
            </Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Değerli Açık Kaynak Projelerini Yapay Zeka ile Keşfedin
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
            Binlerce GitHub deposunu tek tek taramak yerine doğal dilde arayın; gerçek README ve
            GitHub metriklerine dayalı 0–100 puanlama, otomatik kategorizasyon ve detaylı analizlere
            anında ulaşın.
          </p>

          <form onSubmit={handleSearchSubmit} className="mt-5 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={nlQuery}
                onChange={(e) => setNlQuery(e.target.value)}
                placeholder="Ne tür bir açık kaynak proje arıyorsunuz? Türkçe veya İngilizce yazın..."
                className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <Button type="submit" size="lg" className="shrink-0">
              <Sparkles className="h-4 w-4" />
              Akıllı Arama Yap
            </Button>
          </form>

          {/* Example NL Queries */}
          <div className="mt-4 flex flex-wrap gap-2">
            {EXAMPLE_NL_QUERIES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() =>
                  router.push(`/discover?mode=natural&q=${encodeURIComponent(example)}`)
                }
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:border-emerald-500/40 hover:text-[var(--text-primary)] transition-colors cursor-pointer text-left"
              >
                &ldquo;{example}&rdquo;
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)
        ) : (
          <>
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  Senkronize Depolar
                </span>
                <Database className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold">
                {data?.kpis.totalRepos ?? 0}
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {data?.kpis.abandonedReposCount ?? 0} inaktif / terk edilmiş tespit edildi
              </p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  AI Analizi Tamamlanan
                </span>
                <Sparkles className="h-4 w-4 text-sky-500" />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold">
                {data?.kpis.analyzedReposCount ?? 0}
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {data?.kpis.activeJobs
                  ? `${data.kpis.activeJobs} arka plan görevi sürüyor`
                  : "Önbellekli akıllı analiz sistemi"}
              </p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  Ortalama Proje Puanı
                </span>
                <Award className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold">
                {data?.kpis.avgScore ? `${data.kpis.avgScore}/100` : "—"}
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                6 kriterli nesnel + AI puanlama
              </p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  Kaydedilen Projeler
                </span>
                <Bookmark className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold">
                {data?.kpis.savedCount ?? 0}
              </p>
              <Link
                href="/saved"
                className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-500 hover:underline"
              >
                Koleksiyonu görüntüle <ArrowRight className="h-3 w-3" />
              </Link>
            </Card>
          </>
        )}
      </div>

      {/* Smart Discovery Shortcuts */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Akıllı Keşif Koleksiyonları
          </h2>
          <Link
            href="/discover"
            className="text-xs font-medium text-emerald-500 hover:underline inline-flex items-center gap-1"
          >
            Tüm filtreler <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
          {SMART_SHORTCUTS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                href={`/discover?preset=${item.id}`}
                className="flex flex-col items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 hover:border-emerald-500/40 hover:bg-emerald-500/[0.03] transition-all"
              >
                <Icon className="h-4 w-4 text-emerald-500" />
                <span className="text-xs font-medium leading-snug text-[var(--text-primary)]">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Interactive Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Kategori Dağılımı
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Keşfedilen gerçek GitHub depolarının otomatik kategorizasyonu
            </p>
          </div>
          {data && data.categoryDistribution.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.categoryDistribution} layout="vertical" margin={{ left: 10, right: 16 }}>
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={130}
                    tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" name="Depo Sayısı" fill="#10b981" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 flex-col items-center justify-center text-center text-xs text-[var(--text-muted)]">
              <p>Henüz kategori istatistiği oluşmadı.</p>
              <Link href="/discover" className="mt-2 text-emerald-500 hover:underline">
                Gerçek GitHub projelerini keşfetmeye başlayın →
              </Link>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              6 Kriterli Ortalama Kalite Profili (%)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Analiz edilen projelerin kriter bazlı yüzdelik başarı ortalaması
            </p>
          </div>
          {data && data.criteriaAverages.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={data.criteriaAverages}>
                  <PolarGrid stroke="var(--border-subtle)" />
                  <PolarAngleAxis
                    dataKey="kriter"
                    tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                  />
                  <Radar
                    name="Ortalama %"
                    dataKey="ortalama"
                    stroke="#10b981"
                    fill="#10b981"
                    fillOpacity={0.22}
                  />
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
          ) : (
            <div className="flex h-64 flex-col items-center justify-center text-center text-xs text-[var(--text-muted)]">
              <p>Henüz puanlanmış proje bulunmuyor.</p>
              <Link href="/analysis" className="mt-2 text-emerald-500 hover:underline">
                İlk GitHub deposunu yapay zeka ile analiz edin →
              </Link>
            </div>
          )}
        </Card>
      </div>

      {/* Recent Analyzed Repositories */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Son Analiz Edilen Projeler
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Gerçek GitHub verisi ve README incelemesi tamamlanan depolar
            </p>
          </div>
          <Link
            href="/analysis"
            className="text-xs font-medium text-emerald-500 hover:underline inline-flex items-center gap-1"
          >
            Yeni analiz başlat <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-48" />
            ))}
          </div>
        ) : data && data.recentAnalyzed.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {data.recentAnalyzed.map((repo) => (
              <RepoCard key={repo.id} repo={repo} />
            ))}
          </div>
        ) : (
          <Card className="p-8 text-center">
            <AlertTriangle className="mx-auto h-7 w-7 text-amber-500 mb-2" />
            <h3 className="text-sm font-semibold">Henüz Analiz Edilmiş Depo Yok</h3>
            <p className="mt-1 text-xs text-[var(--text-muted)] max-w-md mx-auto">
              Sahte veya sabit veri kullanılmaz. Proje Keşfet veya Yapay Zeka Analizi sayfasından
              gerçek GitHub depolarını arayıp analiz ettiğinizde burada görünecektir.
            </p>
            <div className="mt-4 flex justify-center gap-2.5">
              <Link href="/discover">
                <Button size="sm">Projeleri Keşfet</Button>
              </Link>
              <Link href="/analysis">
                <Button variant="secondary" size="sm">
                  Depo Analiz Et
                </Button>
              </Link>
            </div>
          </Card>
        )}
      </div>

      {/* Recent Searches */}
      {data && data.recentSearches.length > 0 && (
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <History className="h-4 w-4 text-[var(--text-muted)]" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Son Aramalarınız</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.recentSearches.map((s) => (
              <Link
                key={s.id}
                href={`/discover?mode=${s.isNaturalLang ? "natural" : "standard"}&q=${encodeURIComponent(s.query)}`}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs hover:border-emerald-500/40 transition-colors"
              >
                <span className="font-medium text-[var(--text-primary)]">{s.query}</span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  ({s.resultCount} sonuç · {formatRelativeDateTr(s.createdAt)})
                </span>
              </Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
