"use client";

import { getScoreTier } from "@/lib/utils";
import type { ProjectScoreDTO } from "@/types/repo";

export function ScoreRing({
  score,
  size = 76,
  strokeWidth = 6,
  showLabel = true,
}: {
  score: number;
  size?: number;
  strokeWidth?: number;
  showLabel?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const tier = getScoreTier(clamped);

  return (
    <div className="inline-flex flex-col items-center gap-1">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-200 dark:text-white/10"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={tier.strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-lg font-bold leading-none text-[var(--text-primary)]">
            {clamped}
          </span>
          <span className="text-[10px] font-medium text-[var(--text-muted)]">/100</span>
        </div>
      </div>
      {showLabel && (
        <span className={`text-xs font-semibold ${tier.colorClass}`}>{tier.label}</span>
      )}
    </div>
  );
}

export function ScoreBreakdownBars({ score }: { score: ProjectScoreDTO }) {
  const rationale = score.aiEstimatesJson?.rationale;
  const rows = [
    {
      label: "Kod Kalitesi Göstergeleri",
      value: score.codeQualityScore,
      max: 20,
      note: rationale?.codeQuality,
    },
    {
      label: "Dokümantasyon",
      value: score.documentationScore,
      max: 15,
      note: rationale?.documentation,
    },
    {
      label: "Topluluk Aktivitesi",
      value: score.communityScore,
      max: 15,
      note: rationale?.community,
    },
    {
      label: "Bakım ve Güncellemeler",
      value: score.maintenanceScore,
      max: 15,
      note: rationale?.maintenance,
    },
    {
      label: "Pratik Kullanışlılık",
      value: score.usefulnessScore,
      max: 20,
      note: rationale?.usefulness,
    },
    {
      label: "Güvenlik ve Güvenilirlik Göstergeleri",
      value: score.securityReliabilityScore,
      max: 15,
      note: rationale?.securityReliability,
    },
  ];

  return (
    <div className="space-y-3.5">
      {rows.map((row) => {
        const pct = Math.round((row.value / row.max) * 100);
        const barColor =
          pct >= 80
            ? "bg-emerald-500"
            : pct >= 60
              ? "bg-teal-500"
              : pct >= 45
                ? "bg-amber-500"
                : "bg-rose-500";
        return (
          <div key={row.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--text-primary)]">{row.label}</span>
              <span className="font-mono font-semibold text-[var(--text-secondary)]">
                {row.value} / {row.max}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/8">
              <div
                className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            {row.note && (
              <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">{row.note}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
