"use client";

import * as React from "react";
import Link from "next/link";
import {
  Star,
  GitFork,
  Clock,
  Bookmark,
  BookmarkCheck,
  Sparkles,
  AlertTriangle,
  ExternalLink,
  Scale,
  Loader2,
} from "lucide-react";
import { Card, Badge, Button } from "@/components/ui/primitives";
import {
  formatCompactNumber,
  formatRelativeDateTr,
  getScoreTier,
  LANGUAGE_COLORS,
} from "@/lib/utils";
import type { RepositoryDTO } from "@/types/repo";

export function RepoCard({
  repo,
  isSaved = false,
  onToggleSave,
  onAnalyzed,
}: {
  repo: RepositoryDTO;
  isSaved?: boolean;
  onToggleSave?: (repoId: string, currentlySaved: boolean) => Promise<void> | void;
  onAnalyzed?: (updated: RepositoryDTO) => void;
}) {
  const [saved, setSaved] = React.useState(isSaved);
  const [saving, setSaving] = React.useState(false);
  const [analyzing, setAnalyzing] = React.useState(false);
  const [localScore, setLocalScore] = React.useState<number | null>(
    repo.scores?.[0]?.overallScore ?? null
  );

  React.useEffect(() => {
    setSaved(isSaved);
  }, [isSaved]);

  React.useEffect(() => {
    if (repo.scores?.[0]?.overallScore !== undefined) {
      setLocalScore(repo.scores[0].overallScore);
    }
  }, [repo.scores]);

  async function handleSave(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setSaving(true);
    try {
      if (onToggleSave) {
        await onToggleSave(repo.id, saved);
        setSaved(!saved);
      } else {
        if (saved) {
          await fetch(`/api/saved?repositoryId=${encodeURIComponent(repo.id)}`, {
            method: "DELETE",
          });
          setSaved(false);
        } else {
          await fetch("/api/saved", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ repositoryId: repo.id }),
          });
          setSaved(true);
        }
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickAnalyze(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setAnalyzing(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repository: repo.fullName }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.score?.overallScore !== undefined) {
          setLocalScore(data.score.overallScore);
        }
        if (data.repository && onAnalyzed) {
          onAnalyzed(data.repository);
        }
      }
    } finally {
      setAnalyzing(false);
    }
  }

  const langColor = repo.language ? LANGUAGE_COLORS[repo.language] ?? "#94a3b8" : "#94a3b8";
  const scoreTier = localScore !== null ? getScoreTier(localScore) : null;
  const detailHref = `/project/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}`;

  return (
    <Card className="group flex flex-col justify-between p-5 hover:border-emerald-500/35 hover:shadow-md transition-all duration-200">
      <div>
        {/* Top Row: Avatar, Name, Score */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {repo.ownerAvatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={repo.ownerAvatarUrl}
                alt={repo.owner}
                className="h-9 w-9 shrink-0 rounded-lg border border-[var(--border-subtle)] object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-elevated)] font-mono text-xs font-semibold text-[var(--text-secondary)]">
                {repo.owner.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <Link
                href={detailHref}
                className="block truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-emerald-500 transition-colors"
              >
                {repo.name}
              </Link>
              <p className="truncate font-mono text-xs text-[var(--text-muted)]">
                {repo.owner}
              </p>
            </div>
          </div>

          {localScore !== null && scoreTier ? (
            <div
              className={`shrink-0 rounded-lg border px-2.5 py-1 text-center ${scoreTier.bgClass}`}
              title={`RepoZeka Puanı: ${localScore}/100 (${scoreTier.label})`}
            >
              <span className="font-mono text-sm font-bold leading-none">{localScore}</span>
              <span className="text-[10px] opacity-75">/100</span>
            </div>
          ) : (
            <button
              onClick={handleQuickAnalyze}
              disabled={analyzing}
              title="Yapay Zeka ile Analiz Et ve Puanla"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-emerald-500/40 hover:text-emerald-500 transition-colors cursor-pointer disabled:opacity-50"
            >
              {analyzing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>{analyzing ? "Analiz..." : "Analiz Et"}</span>
            </button>
          )}
        </div>

        {/* Description */}
        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)] min-h-[2.4rem]">
          {repo.description || "Bu GitHub deposu için açıklama belirtilmemiş."}
        </p>

        {/* Badges: Category, Abandoned, Topics */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {repo.primaryCategory && (
            <Badge variant="emerald">{repo.primaryCategory.nameTr}</Badge>
          )}
          {repo.isAbandoned && (
            <Badge variant="rose" title={repo.abandonmentReason || "Uzun süredir güncellenmemiş"}>
              <AlertTriangle className="h-3 w-3" />
              <span>İnaktif / Terk Edilmiş</span>
            </Badge>
          )}
          {repo.license && (
            <Badge variant="default">
              <Scale className="h-3 w-3 opacity-70" />
              <span>{repo.license}</span>
            </Badge>
          )}
          {repo.topics.slice(0, 2).map((topic) => (
            <Badge key={topic} variant="default" className="font-mono text-[11px]">
              #{topic}
            </Badge>
          ))}
        </div>
      </div>

      {/* Footer Metrics + Actions */}
      <div className="mt-4 pt-3.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
          {repo.language && (
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: langColor }}
              />
              {repo.language}
            </span>
          )}
          <span className="inline-flex items-center gap-1 font-mono">
            <Star className="h-3.5 w-3.5 text-amber-500" />
            {formatCompactNumber(repo.stars)}
          </span>
          <span className="inline-flex items-center gap-1 font-mono">
            <GitFork className="h-3.5 w-3.5" />
            {formatCompactNumber(repo.forks)}
          </span>
          <span className="inline-flex items-center gap-1" title="Son güncelleme">
            <Clock className="h-3.5 w-3.5" />
            {formatRelativeDateTr(repo.pushedAtGithub)}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleSave}
            disabled={saving}
            title={saved ? "Kaydedilenlerden çıkar" : "Projeyi kaydet"}
            className="h-8 w-8"
          >
            {saved ? (
              <BookmarkCheck className="h-4 w-4 text-emerald-500" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
          </Button>
          <a
            href={repo.htmlUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="GitHub'da aç"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-slate-200/60 dark:hover:bg-white/6 hover:text-[var(--text-primary)] transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </Card>
  );
}
