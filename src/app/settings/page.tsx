"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import {
  Settings,
  Sun,
  Moon,
  Database,
  ShieldCheck,
  Activity,
  Sparkles,
  Trash2,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import { Card, Badge, Button, Skeleton } from "@/components/ui/primitives";
import { formatDateTimeTr } from "@/lib/utils";
import type { RateLimitDTO } from "@/types/repo";

interface StatusPayload {
  github: RateLimitDTO;
  ai: {
    openaiConfigured: boolean;
    model: string;
    modeLabel: string;
  };
  database: {
    connected: boolean;
    repositories: number;
    analyses: number;
    savedProjects: number;
    cacheEntries: number;
    pendingJobs: number;
    averageScore: number;
  };
}

export default function SettingsPage() {
  const { resolvedTheme, setTheme } = useTheme();
  const [status, setStatus] = React.useState<StatusPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [clearing, setClearing] = React.useState(false);
  const [cacheMessage, setCacheMessage] = React.useState<string | null>(null);

  const loadStatus = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/status");
      if (res.ok) setStatus(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  async function clearCache(scope: "expired" | "all") {
    setClearing(true);
    setCacheMessage(null);
    try {
      const res = await fetch(`/api/status?scope=${scope}`, { method: "DELETE" });
      const data = await res.json();
      setCacheMessage(data.message || "Önbellek güncellendi.");
      await loadStatus();
    } finally {
      setClearing(false);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Settings className="h-6 w-6 text-emerald-500" />
            Ayarlar ve Sistem Durumu
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Görünüm tercihleri, GitHub API hız limitleri, OpenAI motoru ve PostgreSQL önbellek
            yönetimi.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void loadStatus()}>
          <RefreshCw className="h-4 w-4" />
          Durumu Yenile
        </Button>
      </div>

      {/* Theme Appearance */}
      <Card className="p-6">
        <h2 className="text-base font-semibold">Görünüm ve Tema</h2>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Çalışma ortamınıza uygun koyu antrasit veya aydınlık SaaS arayüz temasını seçin.
        </p>
        <div className="mt-4 flex gap-3">
          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium cursor-pointer transition-all ${
              resolvedTheme === "dark"
                ? "border-emerald-500 bg-emerald-500/10 text-emerald-400"
                : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
            }`}
          >
            <Moon className="h-4 w-4" />
            Koyu Mod (Antrasit)
          </button>
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium cursor-pointer transition-all ${
              resolvedTheme === "light"
                ? "border-emerald-500 bg-emerald-500/10 text-emerald-600"
                : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
            }`}
          >
            <Sun className="h-4 w-4" />
            Açık Mod
          </button>
        </div>
      </Card>

      {/* API & Database Health */}
      {loading || !status ? (
        <Skeleton className="h-48" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-500" />
                GitHub API Bağlantısı
              </h3>
              <Badge variant={status.github.authenticated ? "emerald" : "amber"}>
                {status.github.authenticated ? "Token Aktif" : "Genel Erişim"}
              </Badge>
            </div>
            <div className="space-y-1.5 text-xs text-[var(--text-secondary)]">
              <div className="flex justify-between">
                <span>Kalan İstek Limiti:</span>
                <span className="font-mono font-semibold text-[var(--text-primary)]">
                  {status.github.remaining} / {status.github.limit}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Limit Sıfırlama:</span>
                <span className="font-mono">
                  {status.github.resetAt ? formatDateTimeTr(status.github.resetAt) : "—"}
                </span>
              </div>
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-sky-500" />
                Yapay Zeka Analiz Motoru
              </h3>
              <Badge variant={status.ai.openaiConfigured ? "emerald" : "sky"}>
                {status.ai.openaiConfigured ? "OpenAI Aktif" : "Yapısal Motor"}
              </Badge>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">{status.ai.modeLabel}</p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Prompt injection koruması ve yapılandırılmış JSON şema doğrulaması sunucu tarafında
              her zaman etkindir.
            </p>
          </Card>

          <Card className="p-5 md:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Database className="h-4 w-4 text-emerald-500" />
                PostgreSQL Veritabanı ve Önbellek
              </h3>
              <Badge variant="emerald">
                <CheckCircle2 className="h-3 w-3" /> Bağlı
              </Badge>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
                <span className="text-[var(--text-muted)] block">Depolar</span>
                <span className="font-mono text-base font-bold">{status.database.repositories}</span>
              </div>
              <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
                <span className="text-[var(--text-muted)] block">AI Analizleri</span>
                <span className="font-mono text-base font-bold">{status.database.analyses}</span>
              </div>
              <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
                <span className="text-[var(--text-muted)] block">Kaydedilen</span>
                <span className="font-mono text-base font-bold">{status.database.savedProjects}</span>
              </div>
              <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
                <span className="text-[var(--text-muted)] block">API Önbellek</span>
                <span className="font-mono text-base font-bold">{status.database.cacheEntries}</span>
              </div>
              <div className="rounded-lg bg-[var(--bg-elevated)] p-3">
                <span className="text-[var(--text-muted)] block">Bekleyen İş</span>
                <span className="font-mono text-base font-bold">{status.database.pendingJobs}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
              <div className="text-xs text-emerald-500">{cacheMessage}</div>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={clearing}
                  onClick={() => void clearCache("expired")}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Süresi Dolmuş Önbelleği Temizle
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={clearing}
                  onClick={() => void clearCache("all")}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Tüm API Önbelleğini Temizle
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Security & Environment Guide */}
      <Card className="p-6 space-y-3">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          Güvenli API Anahtarı Yapılandırması (.env)
        </h2>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Güvenlik gereği API anahtarları asla tarayıcıya (frontend) gönderilmez ve yalnızca sunucu
          tarafındaki <code className="font-mono">.env</code> dosyasından okunur. Saatte 5.000
          GitHub API isteği ve OpenAI LLM tabanlı derin analiz için proje kök dizinindeki{" "}
          <code className="font-mono">.env</code> dosyasına şu değişkenleri ekleyip sunucuyu
          yeniden başlatabilirsiniz:
        </p>
        <pre className="rounded-lg bg-[#0d1016] border border-[var(--border-subtle)] p-4 font-mono text-xs text-slate-200 overflow-x-auto">
          <code>{`GITHUB_TOKEN="ghp_..."\nOPENAI_API_KEY="sk-..."\nOPENAI_MODEL="gpt-4o-mini"`}</code>
        </pre>
      </Card>
    </div>
  );
}
