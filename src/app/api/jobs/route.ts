import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enqueueAnalysisJobs, processNextAnalysisJobs } from "@/lib/jobs";

const enqueueSchema = z.object({
  repositories: z.array(z.string().min(3)).min(1).max(20),
  forceRefresh: z.boolean().optional().default(false),
});

export async function GET() {
  try {
    // Nudge worker if any pending jobs exist
    void processNextAnalysisJobs();

    const jobs = await prisma.analysisJob.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    return NextResponse.json({ jobs });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Arka plan görevleri yüklenemedi." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = enqueueSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "En az bir geçerli GitHub deposu belirtmelisiniz (en fazla 20)." },
        { status: 400 }
      );
    }

    const jobs = await enqueueAnalysisJobs(parsed.data.repositories, parsed.data.forceRefresh);

    return NextResponse.json({
      message: `${jobs.length} depo arka plan analiz kuyruğuna eklendi.`,
      jobs,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Kuyruğa ekleme başarısız." },
      { status: 500 }
    );
  }
}
