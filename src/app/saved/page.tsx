"use client";

import * as React from "react";
import Link from "next/link";
import { Bookmark, Trash2, Save, Check, Compass } from "lucide-react";
import { Card, Button, Skeleton, EmptyState } from "@/components/ui/primitives";
import { RepoCard } from "@/components/repo-card";
import type { RepositoryDTO } from "@/types/repo";

interface SavedEntry {
  id: string;
  repositoryId: string;
  notes: string | null;
  tags: string[];
  createdAt: string;
  repository: RepositoryDTO;
}

export default function SavedProjectsPage() {
  const [items, setItems] = React.useState<SavedEntry[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [notesDraft, setNotesDraft] = React.useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = React.useState<string | null>(null);

  const loadSaved = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/saved");
      if (res.ok) {
        const d = await res.json();
        const list: SavedEntry[] = d.items ?? [];
        setItems(list);
        const drafts: Record<string, string> = {};
        for (const entry of list) {
          drafts[entry.repositoryId] = entry.notes ?? "";
        }
        setNotesDraft(drafts);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadSaved();
  }, [loadSaved]);

  async function removeSaved(repoId: string) {
    await fetch(`/api/saved?repositoryId=${encodeURIComponent(repoId)}`, {
      method: "DELETE",
    });
    setItems((prev) => prev.filter((x) => x.repositoryId !== repoId));
  }

  async function saveNote(repoId: string) {
    await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        repositoryId: repoId,
        notes: notesDraft[repoId] ?? "",
      }),
    });
    setSavedNotice(repoId);
    setTimeout(() => setSavedNotice(null), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Bookmark className="h-6 w-6 text-emerald-500" />
            Kaydedilen Projeler
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            İncelediğiniz ve takip etmek istediğiniz GitHub projeleri ile kişisel notlarınız.
          </p>
        </div>
        <Link href="/discover">
          <Button variant="secondary" size="sm">
            <Compass className="h-4 w-4" />
            Yeni Proje Keşfet
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-60" />
          ))}
        </div>
      ) : items.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {items.map((entry) => (
            <div key={entry.id} className="flex flex-col gap-2">
              <RepoCard
                repo={entry.repository}
                isSaved={true}
                onToggleSave={async (repoId) => {
                  await removeSaved(repoId);
                }}
              />
              <Card className="p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-medium text-[var(--text-muted)]">
                    Kişisel Not
                  </label>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs"
                      onClick={() => void saveNote(entry.repositoryId)}
                    >
                      {savedNotice === entry.repositoryId ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-500" /> Kaydedildi
                        </>
                      ) : (
                        <>
                          <Save className="h-3.5 w-3.5" /> Notu Kaydet
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs text-rose-500 hover:text-rose-400"
                      onClick={() => void removeSaved(entry.repositoryId)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={notesDraft[entry.repositoryId] ?? ""}
                  onChange={(e) =>
                    setNotesDraft((prev) => ({
                      ...prev,
                      [entry.repositoryId]: e.target.value,
                    }))
                  }
                  placeholder="Bu proje hakkında kullanım fikrinizi veya notlarınızı yazın..."
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-emerald-500/60 focus:outline-none"
                />
              </Card>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Bookmark className="h-6 w-6" />}
          title="Henüz Kaydedilmiş Projeniz Yok"
          description="Keşfettiğiniz projelerin sağ altındaki yer imi simgesine tıklayarak kendi koleksiyonunuzu oluşturabilirsiniz."
          action={
            <Link href="/discover">
              <Button size="sm">Projeleri Keşfet</Button>
            </Link>
          }
        />
      )}
    </div>
  );
}
