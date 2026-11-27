import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCompactNumber(num: number | null | undefined): string {
  if (num === null || num === undefined) return "0";
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}B`;
  return num.toLocaleString("tr-TR");
}

export function formatDateTr(date: string | Date | null | undefined): string {
  if (!date) return "Bilinmiyor";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "Bilinmiyor";
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateTimeTr(date: string | Date | null | undefined): string {
  if (!date) return "Bilinmiyor";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "Bilinmiyor";
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatRelativeDateTr(date: string | Date | null | undefined): string {
  if (!date) return "Bilinmiyor";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "Bilinmiyor";

  const diffMs = Date.now() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Az önce";
  if (diffMins < 60) return `${diffMins} dk önce`;
  if (diffHours < 24) return `${diffHours} saat önce`;
  if (diffDays < 30) return `${diffDays} gün önce`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} ay önce`;
  return `${Math.floor(diffDays / 365)} yıl önce`;
}

export function getScoreTier(score: number): {
  label: string;
  colorClass: string;
  bgClass: string;
  strokeColor: string;
} {
  if (score >= 85) {
    return {
      label: "Mükemmel",
      colorClass: "text-emerald-500 dark:text-emerald-400",
      bgClass: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
      strokeColor: "#10b981",
    };
  }
  if (score >= 70) {
    return {
      label: "Çok İyi",
      colorClass: "text-teal-500 dark:text-teal-400",
      bgClass: "bg-teal-500/12 text-teal-600 dark:text-teal-400 border-teal-500/25",
      strokeColor: "#14b8a6",
    };
  }
  if (score >= 55) {
    return {
      label: "İyi",
      colorClass: "text-sky-500 dark:text-sky-400",
      bgClass: "bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25",
      strokeColor: "#0ea5e9",
    };
  }
  if (score >= 40) {
    return {
      label: "Orta",
      colorClass: "text-amber-500 dark:text-amber-400",
      bgClass: "bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25",
      strokeColor: "#f59e0b",
    };
  }
  return {
    label: "Geliştirilmeli",
    colorClass: "text-rose-500 dark:text-rose-400",
    bgClass: "bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25",
    strokeColor: "#f43f5e",
  };
}

export function detectAbandonment(repo: {
  isArchived: boolean;
  pushedAtGithub: Date | string;
  openIssues: number;
  stars: number;
}): { isAbandoned: boolean; reason: string | null } {
  if (repo.isArchived) {
    return {
      isAbandoned: true,
      reason: "Depo sahibi tarafından arşivlenmiş (salt okunur).",
    };
  }
  const pushed = new Date(repo.pushedAtGithub);
  const daysSincePush = Math.floor((Date.now() - pushed.getTime()) / 86400000);

  if (daysSincePush > 540) {
    return {
      isAbandoned: true,
      reason: `${Math.floor(daysSincePush / 30)} aydır yeni kod güncellemesi yapılmamış.`,
    };
  }
  if (daysSincePush > 365 && repo.openIssues > 25) {
    return {
      isAbandoned: true,
      reason: `1 yılı aşkın süredir güncellenmemiş ve ${repo.openIssues} açık sorun birikmiş.`,
    };
  }
  return { isAbandoned: false, reason: null };
}

export const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572A5",
  Rust: "#dea584",
  Go: "#00ADD8",
  Java: "#b07219",
  "C++": "#f34b7d",
  C: "#555555",
  "C#": "#178600",
  PHP: "#4F5D95",
  Ruby: "#701516",
  Swift: "#F05138",
  Kotlin: "#A97BFF",
  Dart: "#00B4AB",
  Shell: "#89e051",
  Vue: "#41b883",
  Svelte: "#ff3e00",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Solidity: "#AA6746",
};
