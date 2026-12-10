import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Used only so the client can be constructed when DATABASE_URL is absent,
 * such as `next build` in CI. Callers must check `isDatabaseConfigured`
 * before querying.
 */
const FALLBACK_DATABASE_URL = "postgresql://127.0.0.1:5432/quick_ticket";

export const DATABASE_NOT_CONFIGURED_MESSAGE =
  "DATABASE_URL is not set. Add it to your environment before using tickets.";

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function createPrismaClient(): PrismaClient {
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL ?? FALLBACK_DATABASE_URL,
  });

  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
