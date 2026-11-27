import { prisma } from "@/lib/prisma";
import { fetchAndSyncFullRepository } from "@/lib/github";
import { analyzeAndScoreRepository } from "@/lib/ai-analyzer";
import { parseGitHubRepoInput } from "@/lib/security";

let isWorkerRunning = false;

/**
 * Enqueue one or more GitHub repositories for background AI analysis.
 */
export async function enqueueAnalysisJobs(repoInputs: string[], forceRefresh = false) {
  const createdJobs = [];

  for (const raw of repoInputs) {
    const parsed = parseGitHubRepoInput(raw);
    if (!parsed) continue;
    const fullName = `${parsed.owner}/${parsed.repo}`;

    // Skip if already queued or processing
    const existingActive = await prisma.analysisJob.findFirst({
      where: {
        repositoryFullName: { equals: fullName, mode: "insensitive" },
        status: { in: ["PENDING", "PROCESSING"] },
      },
    });
    if (existingActive) {
      createdJobs.push(existingActive);
      continue;
    }

    const job = await prisma.analysisJob.create({
      data: {
        repositoryFullName: fullName,
        status: "PENDING",
        progress: 0,
        forceRefresh,
      },
    });
    createdJobs.push(job);
  }

  // Trigger non-blocking background worker
  void processNextAnalysisJobs();

  return createdJobs;
}

/**
 * Processes pending jobs sequentially in the background so GitHub API
 * rate limits are respected and HTTP requests return immediately.
 */
export async function processNextAnalysisJobs() {
  if (isWorkerRunning) return;
  isWorkerRunning = true;

  try {
    while (true) {
      const nextJob = await prisma.analysisJob.findFirst({
        where: { status: "PENDING" },
        orderBy: { createdAt: "asc" },
      });

      if (!nextJob) break;

      await prisma.analysisJob.update({
        where: { id: nextJob.id },
        data: { status: "PROCESSING", progress: 20 },
      });

      try {
        const parsed = parseGitHubRepoInput(nextJob.repositoryFullName);
        if (!parsed) {
          throw new Error("Geçersiz depo formatı (sahip/depo bekleniyor).");
        }

        const repo = await fetchAndSyncFullRepository(
          parsed.owner,
          parsed.repo,
          nextJob.forceRefresh
        );

        await prisma.analysisJob.update({
          where: { id: nextJob.id },
          data: { progress: 65 },
        });

        await analyzeAndScoreRepository(repo.id, nextJob.forceRefresh);

        await prisma.analysisJob.update({
          where: { id: nextJob.id },
          data: {
            status: "COMPLETED",
            progress: 100,
            completedAt: new Date(),
            error: null,
          },
        });
      } catch (err) {
        await prisma.analysisJob.update({
          where: { id: nextJob.id },
          data: {
            status: "FAILED",
            error: err instanceof Error ? err.message : "Bilinmeyen analiz hatası",
            completedAt: new Date(),
          },
        });
      }

      // Gentle throttle between background jobs
      await new Promise((r) => setTimeout(r, 400));
    }
  } finally {
    isWorkerRunning = false;
  }
}
