"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  LayoutDashboard,
  Compass,
  Sparkles,
  Grid2x2,
  Flame,
  Gem,
  Bookmark,
  GitCompareArrows,
  Settings,
  Search,
  Sun,
  Moon,
  Menu,
  X,
  Activity,
  FolderGit2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { RateLimitDTO } from "@/types/repo";

const NAV_ITEMS = [
  { href: "/", label: "Genel Bakış", icon: LayoutDashboard },
  { href: "/discover", label: "Proje Keşfet", icon: Compass },
  { href: "/analysis", label: "Yapay Zeka Analizi", icon: Sparkles },
  { href: "/categories", label: "Kategoriler", icon: Grid2x2 },
  { href: "/trending", label: "Trendler", icon: Flame },
  { href: "/underrated", label: "Keşfedilmemiş Cevherler", icon: Gem },
  { href: "/saved", label: "Kaydedilen Projeler", icon: Bookmark },
  { href: "/compare", label: "Proje Karşılaştır", icon: GitCompareArrows },
  { href: "/settings", label: "Ayarlar", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [quickQuery, setQuickQuery] = React.useState("");
  const [rateLimit, setRateLimit] = React.useState<RateLimitDTO | null>(null);

  React.useEffect(() => {
    setMounted(true);
    fetch("/api/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.github) setRateLimit(d.github);
      })
      .catch(() => {});
  }, [pathname]);

  function handleQuickSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = quickQuery.trim();
    if (!q) return;
    router.push(`/discover?mode=natural&q=${encodeURIComponent(q)}`);
    setMobileOpen(false);
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] z-30">
        <div className="flex h-16 items-center gap-2.5 px-5 border-b border-[var(--border-subtle)]">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-xs">
            <FolderGit2 className="h-4.5 w-4.5" />
          </div>
          <div className="leading-tight">
            <span className="block text-sm font-bold tracking-tight text-[var(--text-primary)]">
              RepoZeka
            </span>
            <span className="block text-[11px] text-[var(--text-muted)]">
              GitHub Zeka Platformu
            </span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                    : "text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-white/[0.04] hover:text-[var(--text-primary)]"
                )}
              >
                <Icon className={cn("h-4 w-4 shrink-0", active && "text-emerald-500")} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom Rate Limit Status */}
        <div className="border-t border-[var(--border-subtle)] p-4">
          <div className="rounded-lg bg-[var(--bg-elevated)] p-3 text-xs">
            <div className="flex items-center justify-between text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Activity className="h-3.5 w-3.5 text-emerald-500" />
                GitHub API
              </span>
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {rateLimit ? `${rateLimit.remaining}/${rateLimit.limit}` : "..."}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              {rateLimit?.authenticated
                ? "Token aktif (saatte 5.000 istek)"
                : "Genel erişim (önbellek aktif)"}
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] flex flex-col z-50">
            <div className="flex h-16 items-center justify-between px-5 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                  <FolderGit2 className="h-4.5 w-4.5" />
                </div>
                <span className="text-sm font-bold">RepoZeka</span>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                        : "text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-white/[0.04]"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 backdrop-blur-md px-4 sm:px-6">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)]"
              aria-label="Menüyü aç"
            >
              <Menu className="h-5 w-5" />
            </button>

            <form onSubmit={handleQuickSearch} className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Doğal dilde proje ara... (örn: 'Yeni başlayanlar için Python projeleri bul')"
                className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-9 pr-20 text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-500 transition-colors cursor-pointer"
              >
                AI Ara
              </button>
            </form>
          </div>

          <div className="flex items-center gap-2">
            {mounted && (
              <button
                onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                title={resolvedTheme === "dark" ? "Açık temaya geç" : "Koyu temaya geç"}
                aria-label="Tema değiştir"
              >
                {resolvedTheme === "dark" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
