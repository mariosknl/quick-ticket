import "dotenv/config";
import { defineConfig } from "prisma/config";

/**
 * Prisma 7 reads the database URL from this file, not from schema.prisma.
 * Generate does not connect. A placeholder keeps `prisma generate` working
 * when DATABASE_URL is not set (install, CI). Commands that touch the
 * database still need a real DATABASE_URL in the environment or `.env`.
 */
const databaseUrl =
  process.env.DATABASE_URL ?? "postgresql://127.0.0.1:5432/quick_ticket";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: databaseUrl,
  },
});
