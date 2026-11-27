"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Loader2,
  ListChecks,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  AlertCircle,
  Send,
} from "lucide-react";
import { Card, Badge, Button, Input, Skeleton, EmptyState } from "@/components/ui/primitives";
import { RepoCard } from "@/components/repo-card";
import { formatRelativeDateTr } from "@/lib/utils";
import type { RepositoryDTO, AnalysisJobDTO } from "@/types/repo";

export default function AiAnalysisPage() {
  const router = useRouter();
  const [singleRepo, setSingleRepo] = React.useState("");
  const [forceRefresh, setForceRefresh] = React.useState(false);
  const [analyzing, setAnalyzing] = React.useState(false);
  const [singleError, setSingleError] = React.useState<string | null>(null);

  const [bulkInput, setBulkInput] = React.useState("");
  const [enqueuing, setEnqueuing] = React.useState(false);
  const [bulkMessage, setBulkMessage] = React.useState<string | null>(null);

  const [analyzedRepos, setAnalyzedRepos] = React.useState<RepositoryDTO[]>([]);
  const [jobs, setJobs] = React.useState<AnalysisJobDTO[]>([]);
  const [loading, setLoading] = React.useState(true);

  const fetchAll = React.useCallback(async () => {
    try {
      const [anRes, jobRes] = await Promise.all([
        fetch("/api/analyze"),
        fetch("/api/jobs"),
      ]);
      if (anRes.ok) {
        const d = await anRes.json();
        setAnalyzedRepos(d.items ?? []);
      }
      if (jobRes.ok) {
        const j = await jobRes.json();
        setJobs(j.jobs ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  // Poll jobs only when any job is PENDING or PROCESSING
  React.useEffect(() => {
    const hasActive = jobs.some((j) => j.status === "PENDING" || j.status === "PROCESSING");
    if (!hasActive) return;
    const timer = setInterval(() => {
      void fetchAll();
    }, 3000);
    return () => clearInterval(timer);
  }, [jobs, fetchAll]);

  async function handleSingleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (!singleRepo.trim()) return;
    setAnalyzing(true);
    setSingleError(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repository: singleRepo.trim(), forceRefresh }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analiz başlatılamadı.");

      if (data.repository) {
        router.push(
          `/project/${encodeURIComponent(data.repository.owner)}/${encodeURIComponent(data.repository.name)}`
        );
      }
    } catch (err) {
      setSingleError(err instanceof Error ? err.message : "Beklenmeyen hata.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleBulkEnqueue(e: React.FormEvent) {
    e.preventDefault();
    const lines = bulkInput
      .split(/[\n,]+/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    setEnqueuing(true);
    setBulkMessage(null);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repositories: lines, forceRefresh }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Kuyruğa eklenemedi.");
      setBulkMessage(data.message);
      setBulkInput("");
      await fetchAll();
    } catch (err) {
      setBulkMessage(err instanceof Error ? err.message : "Kuyruk hatası.");
    } finally {
      setEnqueuing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Yapay Zeka Analizi</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Herhangi bir GitHub deposunu gerçek README ve meta verileriyle anında analiz edin veya
          toplu arka plan kuyruğuna ekleyin.
        </p>
      </div>

      {/* Top Two Action Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Instant Single Repo Analysis */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-500" />
            <h2 className="text-base font-semibold">Anlık Depo Analizi</h2>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Depo adını (<code className="font-mono">sahip/depo</code>) veya GitHub URL&apos;sini
            girin. Önceden analiz edilmişse gereksiz API maliyetini önlemek için önbellekten açılır.
          </p>

          <form onSubmit={handleSingleAnalyze} className="space-y-3">
            <Input
              value={singleRepo}
              onChange={(e) => setSingleRepo(e.target.value)}
              placeholder="Örn: vercel/next.js veya https://github.com/ollama/ollama"
            />
            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={forceRefresh}
                  onChange={(e) => setForceRefresh(e.target.checked)}
                  className="rounded border-[var(--border-subtle)] accent-emerald-600"
                />
                Önbelleği yoksay ve yeniden analiz et
              </label>
              <Button type="submit" disabled={analyzing || !singleRepo.trim()}>
                {analyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analiz Ediliyor...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Analiz Et
                  </>
                )}
              </Button>
            </div>
          </form>

          {singleError && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/8 p-3 text-xs text-rose-500">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{singleError}</span>
            </div>
          )}
        </Card>

        {/* Bulk Background Job Queue */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ListChecks className="h-5 w-5 text-sky-500" />
            <h2 className="text-base font-semibold">Toplu Arka Plan Analiz Kuyruğu</h2>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Birden fazla GitHub deposunu her satıra bir tane gelecek şekilde yapıştırın. Sistem
            GitHub hız limitlerini gözeterek arka planda sırayla analiz eder.
          </p>

          <form onSubmit={handleBulkEnqueue} className="space-y-3">
            <textarea
              rows={3}
              value={bulkInput}
              onChange={(e) => setBulkInput(e.target.value)}
              placeholder={"n8n-io/n8n\nlanggenius/dify\nsupabase/supabase"}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            <div className="flex items-center justify-between gap-2">
              {bulkMessage ? (
                <span className="text-xs text-emerald-500">{bulkMessage}</span>
              ) : (
                <span className="text-[11px] text-[var(--text-muted)]">
                  En fazla 20 depo / parti
                </span>
              )}
              <Button type="submit" variant="secondary" disabled={enqueuing || !bulkInput.trim()}>
                {enqueuing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Kuyruğa Ekle
              </Button>
            </div>
          </form>
        </Card>
      </div>

      {/* Live Background Jobs Table */}
      {jobs.length > 0 && (
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold">Arka Plan Görev Kuyruğu</h2>
            <Button variant="ghost" size="sm" onClick={() => void fetchAll()}>
              <RefreshCw className="h-3.5 w-3.5" />
              Yenile
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-2 pr-4 font-medium">Depo</th>
                  <th className="py-2 pr-4 font-medium">Durum</th>
                  <th className="py-2 pr-4 font-medium">İlerleme</th>
                  <th className="py-2 font-medium">Zaman</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {jobs.slice(0, 10).map((job) => (
                  <tr key={job.id}>
                    <td className="py-2.5 pr-4 font-mono font-medium">{job.repositoryFullName}</td>
                    <td className="py-2.5 pr-4">
                      {job.status === "COMPLETED" && (
                        <Badge variant="emerald">
                          <CheckCircle2 className="h-3 w-3" /> Tamamlandı
                        </Badge>
                      )}
                      {job.status === "PROCESSING" && (
                        <Badge variant="sky">
                          <Loader2 className="h-3 w-3 animate-spin" /> İşleniyor
                        </Badge>
                      )}
                      {job.status === "PENDING" && (
                        <Badge variant="amber">
                          <Clock className="h-3 w-3" /> Sırada
                        </Badge>
                      )}
                      {job.status === "FAILED" && (
                        <Badge variant="rose" title={job.error || ""}>
                          <XCircle className="h-3 w-3" /> Hata
                        </Badge>
                      )}
                    </td>
                    <td className="py-2.5 pr-4 w-44">
                      <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            job.status === "FAILED" ? "bg-rose-500" : "bg-emerald-500"
                          }`}
                          style={{ width: `${job.progress}%` }}
                        />
                      </div>
                      {job.error && (
                        <p className="mt-1 text-[11px] text-rose-500 truncate max-w-xs">
                          {job.error}
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 text-[var(--text-muted)]">
                      {formatRelativeDateTr(job.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Analyzed Repositories List */}
      <div>
        <h2 className="text-base font-semibold mb-3">
          Analiz Edilen Depolar ({analyzedRepos.length})
        </h2>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-48" />
            ))}
          </div>
        ) : analyzedRepos.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {analyzedRepos.map((repo) => (
              <RepoCard key={repo.id} repo={repo} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Sparkles className="h-6 w-6" />}
            title="Henüz Analiz Edilmiş Depo Yok"
            description="Yukarıdaki alana herhangi bir GitHub deposu girerek ilk yapay zeka analizini başlatabilirsiniz."
          />
        )}
      </div>
    </div>
  );
}
