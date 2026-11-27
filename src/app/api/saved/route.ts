import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, getDefaultUser } from "@/lib/prisma";

const saveSchema = z.object({
  repositoryId: z.string().min(1),
  notes: z.string().max(2000).optional(),
  tags: z.array(z.string()).max(10).optional(),
});

export async function GET() {
  try {
    const user = await getDefaultUser();
    const saved = await prisma.savedProject.findMany({
      where: { userId: user.id },
      include: {
        repository: {
          include: {
            primaryCategory: true,
            scores: { orderBy: { calculatedAt: "desc" }, take: 1 },
            analyses: { orderBy: { generatedAt: "desc" }, take: 1 },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ items: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Kaydedilen projeler yüklenemedi." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getDefaultUser();
    const body = await req.json();
    const parsed = saveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Geçersiz kayıt verisi." }, { status: 400 });
    }

    const entry = await prisma.savedProject.upsert({
      where: {
        userId_repositoryId: {
          userId: user.id,
          repositoryId: parsed.data.repositoryId,
        },
      },
      update: {
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
        ...(parsed.data.tags !== undefined ? { tags: parsed.data.tags } : {}),
      },
      create: {
        userId: user.id,
        repositoryId: parsed.data.repositoryId,
        notes: parsed.data.notes ?? "",
        tags: parsed.data.tags ?? [],
      },
    });

    return NextResponse.json({ saved: entry });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Proje kaydedilemedi." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await getDefaultUser();
    const { searchParams } = new URL(req.url);
    const repositoryId = searchParams.get("repositoryId");
    if (!repositoryId) {
      return NextResponse.json({ error: "repositoryId gereklidir." }, { status: 400 });
    }

    await prisma.savedProject.deleteMany({
      where: { userId: user.id, repositoryId },
    });

    return NextResponse.json({ removed: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Kayıt silinemedi." },
      { status: 500 }
    );
  }
}
