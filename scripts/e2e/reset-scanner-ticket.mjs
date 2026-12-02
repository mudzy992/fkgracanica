#!/usr/bin/env node
// Retry-only reset of the synthetic scanner ticket; reject unsafe DB before
// loading Prisma, and never log a connection string or QR value.
import { assertSafeE2eDatabase } from './assert-safe-database.mjs';

try {
  const databaseUrl = assertSafeE2eDatabase(process.env.DATABASE_URL, process.env.ALLOW_E2E_SEED);
  const qr = process.env.E2E_TICKET_QR ?? 'ticket_e2e00000000000000000000000000001';
  if (!/^ticket_e2e[a-z0-9]{29}$/.test(qr)) throw new Error('Invalid E2E scanner fixture');
  const [{ PrismaPg }, { PrismaClient }] = await Promise.all([import('@prisma/adapter-pg'), import('@prisma/client')]);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl, max: 1 }) });
  try {
    const result = await prisma.ticket.updateMany({
      where: { qrCode: qr, status: { in: ['USED', 'PAID_AT_BOX_OFFICE'] }, order: { user: { email: 'clan@e2e.fkgracanica.test' } } },
      data: { status: 'PAID_AT_BOX_OFFICE' },
    });
    if (result.count !== 1) throw new Error('Retry fixture was not the paid/used E2E ticket');
  } finally {
    await prisma.$disconnect();
  }
} catch {
  console.error('E2E scanner retry fixture reset failed (details suppressed).');
  process.exitCode = 1;
}
