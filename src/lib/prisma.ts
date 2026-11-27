import { PrismaClient } from "@prisma/client";
import { CATEGORIES } from "@/lib/categories";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  bootstrapped: boolean | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export const DEFAULT_USER_EMAIL = "kesif@repozeka.local";

export async function ensureBootstrapped() {
  if (globalForPrisma.bootstrapped) {
    return;
  }

  // Ensure default workspace user exists
  await prisma.user.upsert({
    where: { email: DEFAULT_USER_EMAIL },
    update: {},
    create: {
      email: DEFAULT_USER_EMAIL,
      name: "RepoZeka Kullanıcısı",
      preferredTheme: "dark",
    },
  });

  // Ensure all 18 required categories exist
  await Promise.all(
    CATEGORIES.map((cat) =>
      prisma.category.upsert({
        where: { slug: cat.slug },
        update: {
          nameTr: cat.nameTr,
          nameEn: cat.nameEn,
          descriptionTr: cat.descriptionTr,
          icon: cat.icon,
          subcategories: cat.subcategories,
        },
        create: {
          slug: cat.slug,
          nameTr: cat.nameTr,
          nameEn: cat.nameEn,
          descriptionTr: cat.descriptionTr,
          icon: cat.icon,
          subcategories: cat.subcategories,
        },
      })
    )
  );

  globalForPrisma.bootstrapped = true;
}

export async function getDefaultUser() {
  await ensureBootstrapped();
  return prisma.user.findUniqueOrThrow({
    where: { email: DEFAULT_USER_EMAIL },
  });
}
