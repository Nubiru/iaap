/**
 * Seed de la base de datos: crea una corrida de ejemplo con algunas entradas de
 * telemetría. Autónomo (imports relativos) para correr con `tsx` sin resolver
 * alias `@/`.
 *
 *   npm run db:seed
 */
import 'dotenv/config';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '../lib/generated/prisma/client';

const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? 'file:./dev.db' });
const prisma = new PrismaClient({ adapter });

async function main(): Promise<void> {
  // Limpieza previa para un seed idempotente.
  await prisma.telemetryEntry.deleteMany();
  await prisma.run.deleteMany();

  const run = await prisma.run.create({
    data: { status: 'COMPLETED', finishedAt: new Date() },
  });

  const base = Date.now();
  const samples = [
    {
      level: 'SUCCESS',
      phase: 'Escaldado (Blanching)',
      message: '[Ciclo Iniciado] Arranque',
      temp: 20,
      hum: 88,
      heater: true,
    },
    {
      level: 'INFO',
      phase: 'Escaldado (Blanching)',
      message: 'Telemetría',
      temp: 66,
      hum: 90,
      heater: true,
    },
    {
      level: 'SUCCESS',
      phase: 'Sudado (Sweating)',
      message: '[Transición] A Sudado',
      temp: 50,
      hum: 78,
      heater: false,
    },
    {
      level: 'INFO',
      phase: 'Secado (Drying)',
      message: 'Telemetría',
      temp: 32,
      hum: 30,
      heater: true,
    },
    {
      level: 'SUCCESS',
      phase: 'Afinado (Conditioning)',
      message: '[Finalizado] Curado completo',
      temp: 18,
      hum: 20,
      heater: false,
    },
  ];

  await prisma.telemetryEntry.createMany({
    data: samples.map((s, i) => ({
      timestamp: new Date(base + i * 1000),
      level: s.level,
      phase: s.phase,
      message: s.message,
      interiorTemp: s.temp,
      exteriorTemp: 22,
      humidity: s.hum,
      heaterStatus: s.heater,
      runId: run.id,
    })),
  });

  const count = await prisma.telemetryEntry.count();
  console.log(`✓ Seed completo: 1 corrida + ${count} entradas de telemetría.`);
}

main()
  .catch((err) => {
    console.error('Error en el seed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
