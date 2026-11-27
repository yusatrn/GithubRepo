"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Star,
  GitFork,
  Users,
  Clock,
  ExternalLink,
  Globe,
  Bookmark,
  BookmarkCheck,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Sparkles,
  Terminal,
  BookOpen,
  Scale,
  Eye,
  Info,
  ArrowLeft,
  Layers,
  GitCompareArrows,
} from "lucide-react";
import { Card, Badge, Button, Skeleton } from "@/components/ui/primitives";
import { ScoreRing, ScoreBreakdownBars } from "@/components/score-ring";
import { RepoCard } from "@/components/repo-card";
import {
  formatCompactNumber,
  formatDateTr,
  formatDateTimeTr,
  formatRelativeDateTr,
  LANGUAGE_COLORS,
} from "@/lib/utils";
import type { RepositoryDTO, AiAnalysisDTO, ProjectScoreDTO } from "@/types/repo";

interface DetailPayload {
  repository: RepositoryDTO;
  analysis: AiAnalysisDTO | null;
  score: ProjectScoreDTO | null;
  saved: { id: string; notes: string | null } | null;
  similarProjects: RepositoryDTO[];
}

export default function ProjectDetailPage() {
  const params = useParams<{ owner: string; repo: string }>();
  const owner = decodeURIComponent(params.owner);
  const repoName = decodeURIComponent(params.repo);

  const [data, setData] = React.useState<DetailPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<"analysis" | "readme">("analysis");
  const [error, setError] = React.useState<string | null>(null);

  const loadData = React.useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await fetch(
          `/api/repositories/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}?refresh=${forceRefresh}`
        );
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Proje detayları alınamadı.");
        setData(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [owner, repoName]
  );

  React.useEffect(() => {
    void loadData(false);
  }, [loadData]);

  async function toggleSave() {
    if (!data) return;
    setSaving(true);
    try {
      if (data.saved) {
        await fetch(`/api/saved?repositoryId=${encodeURIComponent(data.repository.id)}`, {
          method: "DELETE",
        });
        setData({ ...data, saved: null });
      } else {
        const res = await fetch("/api/saved", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ repositoryId: data.repository.id }),
        });
        const json = await res.json();
        setData({ ...data, saved: json.saved });
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-40" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-80 lg:col-span-2" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="p-8 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-rose-500 mb-3" />
        <h1 className="text-lg font-semibold">Proje Yüklenemedi</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">{error}</p>
        <div className="mt-5 flex justify-center gap-2">
          <Link href="/discover">
            <Button variant="secondary">Keşfet&apos;e Dön</Button>
          </Link>
          <Button onClick={() => void loadData(false)}>Tekrar Dene</Button>
        </div>
      </Card>
    );
  }

  const { repository: repo, analysis, score, similarProjects } = data;

  const languagesEntries = repo.languagesJson
    ? Object.entries(repo.languagesJson).sort((a, b) => b[1] - a[1])
    : [];
  const totalBytes = languagesEntries.reduce((acc, [, v]) => acc + v, 0);

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link
        href="/discover"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Proje Keşfet&apos;e Dön
      </Link>

      {/* Project Header Card */}
      <Card className="p-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="flex items-start gap-4 min-w-0">
            {repo.ownerAvatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={repo.ownerAvatarUrl}
                alt={repo.owner}
                className="h-16 w-16 shrink-0 rounded-2xl border border-[var(--border-subtle)] object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-elevated)] font-mono text-lg font-bold">
                {repo.owner.slice(0, 2).toUpperCase()}
              </div>
            )}

            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] break-all">
                  {repo.fullName}
                </h1>
                {repo.primaryCategory && (
                  <Badge variant="emerald">{repo.primaryCategory.nameTr}</Badge>
                )}
                {repo.subCategory && <Badge variant="sky">{repo.subCategory}</Badge>}
                {repo.isAbandoned && (
                  <Badge variant="rose">
                    <AlertTriangle className="h-3 w-3" />
                    İnaktif / Terk Edilmiş
                  </Badge>
                )}
              </div>

              <p className="text-sm text-[var(--text-secondary)] max-w-3xl leading-relaxed">
                {repo.description || "GitHub deposunda açıklama bulunmuyor."}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {repo.topics.map((t) => (
                  <Badge key={t} variant="default" className="font-mono text-[11px]">
                    #{t}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {/* Right Score & Action Buttons */}
          <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-4 shrink-0">
            {score && <ScoreRing score={score.overallScore} size={86} strokeWidth={7} />}
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={toggleSave} disabled={saving}>
                {data.saved ? (
                  <>
                    <BookmarkCheck className="h-4 w-4 text-emerald-500" />
                    Kaydedildi
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4" />
                    Kaydet
                  </>
                )}
              </Button>
              <Link href={`/compare?add=${encodeURIComponent(repo.fullName)}`}>
                <Button variant="secondary" size="sm">
                  <GitCompareArrows className="h-4 w-4" />
                  Karşılaştır
                </Button>
              </Link>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void loadData(true)}
                disabled={refreshing}
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                {refreshing ? "Yenileniyor..." : "Analizi Yenile"}
              </Button>
              <a
                href={repo.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-500 transition-colors"
              >
                GitHub <ExternalLink className="h-3.5 w-3.5" />
              </a>
              {repo.homepageUrl && (
                <a
                  href={repo.homepageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <Globe className="h-3.5 w-3.5" /> Web Sitesi
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Measurable GitHub Metrics Strip */}
        <div className="mt-6 pt-5 border-t border-[var(--border-subtle)]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-500">
              Ölçülebilir GitHub Metrikleri (Doğrudan API Verisi)
            </span>
            {analysis && (
              <span className="text-[11px] text-[var(--text-muted)]">
                Son analiz: {formatDateTimeTr(analysis.generatedAt)} · Motor:{" "}
                <strong className="text-[var(--text-secondary)]">
                  {analysis.engine === "openai" ? `OpenAI (${analysis.modelName})` : "Yapısal Analiz Motoru"}
                </strong>
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
              <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <Star className="h-3.5 w-3.5 text-amber-500" /> Yıldız
              </span>
              <p className="mt-1 font-mono text-base font-bold">{formatCompactNumber(repo.stars)}</p>
            </div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
              <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <GitFork className="h-3.5 w-3.5" /> Fork
              </span>
              <p className="mt-1 font-mono text-base font-bold">{formatCompactNumber(repo.forks)}</p>
            </div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
              <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <Users className="h-3.5 w-3.5" /> Katkıda Bulunan
              </span>
              <p className="mt-1 font-mono text-base font-bold">
                {repo.contributorsCount !== null ? formatCompactNumber(repo.contributorsCount) : "—"}
              </p>
            </div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
              <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <Eye className="h-3.5 w-3.5" /> Açık Sorun
              </span>
              <p className="mt-1 font-mono text-base font-bold">
                {formatCompactNumber(repo.openIssues)}
              </p>
            </div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
              <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <Scale className="h-3.5 w-3.5" /> Lisans
              </span>
              <p className="mt-1 font-mono text-sm font-bold truncate">
                {repo.license || "Belirtilmemiş"}
              </p>
            </div>
            <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
              <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <Clock className="h-3.5 w-3.5" /> Son Güncelleme
              </span>
              <p className="mt-1 text-sm font-semibold" title={formatDateTr(repo.pushedAtGithub)}>
                {formatRelativeDateTr(repo.pushedAtGithub)}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Tabs: AI Analysis vs README Preview */}
      <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2">
        <button
          onClick={() => setActiveTab("analysis")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
            activeTab === "analysis"
              ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Sparkles className="h-4 w-4" />
          Yapay Zeka Analizi & Puanlama
        </button>
        <button
          onClick={() => setActiveTab("readme")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
            activeTab === "readme"
              ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <BookOpen className="h-4 w-4" />
          README Önizleme
        </button>
      </div>

      {activeTab === "analysis" && analysis && score ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Columns: Rich AI Analysis */}
          <div className="lg:col-span-2 space-y-6">
            {/* Explicit AI Estimate Disclaimer */}
            <div className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/8 p-4 text-xs text-[var(--text-secondary)]">
              <Info className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{analysis.aiDisclaimer}</p>
            </div>

            {/* Purpose, Problem Solved, Usefulness */}
            <Card className="p-6 space-y-5">
              <div>
                <h2 className="text-sm font-semibold text-emerald-500 uppercase tracking-wider">
                  Proje Amacı ve Özeti
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-primary)]">
                  {analysis.purpose}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[var(--border-subtle)]">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Hangi Problemi Çözer?
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {analysis.problemSolved}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Neden Faydalı?
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {analysis.usefulness}
                  </p>
                </div>
              </div>
            </Card>

            {/* Main Features & Use Cases */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-5">
                <h3 className="text-sm font-semibold mb-3">Ana Özellikler</h3>
                <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                  {analysis.mainFeatures.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="p-5">
                <h3 className="text-sm font-semibold mb-3">Potansiyel Kullanım Senaryoları</h3>
                <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                  {analysis.useCases.map((uc, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Layers className="h-4 w-4 text-sky-500 shrink-0 mt-0.5" />
                      <span>{uc}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>

            {/* Strengths, Weaknesses, Risks */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="p-5">
                <h3 className="text-sm font-semibold text-emerald-500 mb-3 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" /> Avantajlar
                </h3>
                <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                  {analysis.advantages.map((a, i) => (
                    <li key={i}>• {a}</li>
                  ))}
                </ul>
              </Card>

              <Card className="p-5">
                <h3 className="text-sm font-semibold text-amber-500 mb-3 flex items-center gap-1.5">
                  <XCircle className="h-4 w-4" /> Dezavantajlar
                </h3>
                <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                  {analysis.disadvantages.map((d, i) => (
                    <li key={i}>• {d}</li>
                  ))}
                </ul>
              </Card>

              <Card className="p-5">
                <h3 className="text-sm font-semibold text-rose-500 mb-3 flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4" /> Potansiyel Riskler
                </h3>
                <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                  {analysis.potentialRisks.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              </Card>
            </div>

            {/* Technical Quality & Maintenance Details */}
            <Card className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Dokümantasyon Kalitesi
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {analysis.documentationQuality}
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Kod Kalitesi Göstergeleri
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {analysis.codeQualityIndicators}
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Bakım Durumu
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {analysis.maintenanceStatus}
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Topluluk Aktivitesi
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {analysis.communityActivity}
                </p>
              </div>
            </Card>

            {/* Installation Instructions */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-emerald-500" />
                  Kurulum Talimatları
                </h3>
                <Badge
                  variant={
                    analysis.installationDifficulty === "Kolay"
                      ? "emerald"
                      : analysis.installationDifficulty === "Orta"
                        ? "amber"
                        : "rose"
                  }
                >
                  Zorluk: {analysis.installationDifficulty}
                </Badge>
              </div>
              <div className="space-y-2">
                {analysis.installationSteps.map((step, i) => (
                  <pre
                    key={i}
                    className="rounded-lg bg-[#0d1016] border border-[var(--border-subtle)] px-3.5 py-2.5 font-mono text-xs text-slate-200 overflow-x-auto"
                  >
                    <code>{step}</code>
                  </pre>
                ))}
              </div>
            </Card>
          </div>

          {/* Right Column: Score Breakdown, Languages, Tech Stack, Alternatives */}
          <div className="space-y-6">
            <Card className="p-5">
              <div className="mb-4">
                <h3 className="text-sm font-semibold">Akıllı Puanlama Dağılımı</h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Yapay zeka / yapısal tahmin kriterleri (Toplam 100 puan)
                </p>
              </div>
              <ScoreBreakdownBars score={score} />
            </Card>

            {/* Programming Languages Bar */}
            {languagesEntries.length > 0 && totalBytes > 0 && (
              <Card className="p-5">
                <h3 className="text-sm font-semibold mb-3">Programlama Dilleri</h3>
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] mb-3">
                  {languagesEntries.slice(0, 6).map(([lang, bytes]) => {
                    const pct = (bytes / totalBytes) * 100;
                    return (
                      <div
                        key={lang}
                        style={{
                          width: `${pct}%`,
                          backgroundColor: LANGUAGE_COLORS[lang] ?? "#64748b",
                        }}
                        title={`${lang}: %${pct.toFixed(1)}`}
                      />
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {languagesEntries.slice(0, 6).map(([lang, bytes]) => (
                    <span
                      key={lang}
                      className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: LANGUAGE_COLORS[lang] ?? "#64748b" }}
                      />
                      {lang}{" "}
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        %{((bytes / totalBytes) * 100).toFixed(1)}
                      </span>
                    </span>
                  ))}
                </div>
              </Card>
            )}

            {/* Audience Fit & Commercial Potential */}
            <Card className="p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold mb-2">Teknolojiler</h3>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.technologies.map((tech) => (
                    <Badge key={tech} variant="default">
                      {tech}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)]">
                <h3 className="text-sm font-semibold mb-2">Kimler İçin Uygun?</h3>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.audienceFit.map((aud) => (
                    <Badge key={aud} variant="sky">
                      {aud}
                    </Badge>
                  ))}
                  <Badge variant="emerald">Ticari Potansiyel: {analysis.commercialPotential}</Badge>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)]">
                <h3 className="text-sm font-semibold mb-2">Önerilen Alternatifler</h3>
                <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                  {analysis.recommendedAlternatives.map((alt, i) => (
                    <li key={i}>• {alt}</li>
                  ))}
                </ul>
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <Card className="p-6">
          {repo.readmeContent ? (
            <div className="readme-prose max-w-none overflow-x-auto">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{repo.readmeContent}</ReactMarkdown>
            </div>
          ) : (
            <p className="text-sm text-[var(--text-muted)]">
              Bu depo için README dosyası bulunamadı.
            </p>
          )}
        </Card>
      )}

      {/* Similar Projects */}
      {similarProjects.length > 0 && (
        <div className="pt-2">
          <h2 className="text-base font-semibold mb-3">Benzer Projeler</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {similarProjects.map((sim) => (
              <RepoCard key={sim.id} repo={sim} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
