import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '@/lib/generated/prisma/client';

const DATABASE_URL = process.env.DATABASE_URL ?? 'file:./dev.db';

function createPrismaClient(): PrismaClient {
  // Prisma 7 (generador ESM) usa un driver adapter en lugar del motor nativo.
  const adapter = new PrismaBetterSqlite3({ url: DATABASE_URL });
  return new PrismaClient({ adapter });
}

/**
 * Cliente Prisma único. (Singleton Pattern)
 *
 * Se cachea en `globalThis` para sobrevivir al hot-reload de Next en desarrollo
 * y evitar abrir múltiples conexiones a SQLite (agotaría descriptores y rompería
 * los locks de la base). En producción se crea una sola vez por proceso.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
