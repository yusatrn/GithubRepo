import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, getDefaultUser } from "@/lib/prisma";
import { fetchAndSyncFullRepository } from "@/lib/github";
import { analyzeAndScoreRepository } from "@/lib/ai-analyzer";
import { parseGitHubRepoInput } from "@/lib/security";

const compareSchema = z.object({
  title: z.string().min(2).max(120).optional(),
  repositories: z.array(z.string().min(3)).min(2).max(4),
});

export async function GET() {
  try {
    const user = await getDefaultUser();
    const comparisons = await prisma.projectComparison.findMany({
      where: { userId: user.id },
      include: {
        items: {
          orderBy: { position: "asc" },
          include: {
            repository: {
              include: {
                primaryCategory: true,
                scores: { orderBy: { calculatedAt: "desc" }, take: 1 },
                analyses: { orderBy: { generatedAt: "desc" }, take: 1 },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    return NextResponse.json({ items: comparisons });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Karşılaştırmalar yüklenemedi." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getDefaultUser();
    const body = await req.json();
    const parsed = compareSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Karşılaştırma için 2 ile 4 arasında geçerli GitHub deposu girmelisiniz." },
        { status: 400 }
      );
    }

    const syncedRepos = [];
    for (const raw of parsed.data.repositories) {
      const ref = parseGitHubRepoInput(raw);
      if (!ref) {
        return NextResponse.json(
          { error: `Geçersiz depo formatı: ${raw}` },
          { status: 400 }
        );
      }
      const repo = await fetchAndSyncFullRepository(ref.owner, ref.repo, false);
      await analyzeAndScoreRepository(repo.id, false);
      syncedRepos.push(repo);
    }

    const title =
      parsed.data.title ||
      syncedRepos.map((r) => r.name).join(" vs ");

    const comparison = await prisma.projectComparison.create({
      data: {
        userId: user.id,
        title,
        items: {
          create: syncedRepos.map((r, index) => ({
            repositoryId: r.id,
            position: index,
          })),
        },
      },
      include: {
        items: {
          orderBy: { position: "asc" },
          include: {
            repository: {
              include: {
                primaryCategory: true,
                scores: { orderBy: { calculatedAt: "desc" }, take: 1 },
                analyses: { orderBy: { generatedAt: "desc" }, take: 1 },
              },
            },
          },
        },
      },
    });

    return NextResponse.json({ comparison });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Karşılaştırma oluşturulamadı." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await getDefaultUser();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Karşılaştırma ID gereklidir." }, { status: 400 });
    }

    await prisma.projectComparison.deleteMany({
      where: { id, userId: user.id },
    });

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Karşılaştırma silinemedi." },
      { status: 500 }
    );
  }
}
