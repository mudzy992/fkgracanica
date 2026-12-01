#!/usr/bin/env node
// Fail closed before any Prisma migration, seed, or client connection. Keep
// diagnostics generic: DATABASE_URL can contain credentials or sensitive names.
import { pathToFileURL } from 'node:url';

export function assertSafeE2eDatabase(rawUrl, allowSeed) {
  if (allowSeed !== '1' || typeof rawUrl !== 'string' || !rawUrl || /[\s\\]/.test(rawUrl)) {
    throw new Error('E2E database safety check failed.');
  }
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error('E2E database safety check failed.');
  }
  // Reject libpq/pg connection overrides (host, hostaddr, dbname, service,
  // options, etc.). Prisma's ordinary schema=public option is the sole allowed
  // query option; fragments and encoded/non-identifier DB names fail closed.
  const params = [...url.searchParams];
  const db = url.pathname.slice(1);
  if (!['postgres:', 'postgresql:'].includes(url.protocol) ||
      !['localhost', '127.0.0.1', 'e2e-postgres'].includes(url.hostname) ||
      !/^[A-Za-z0-9_-]+$/.test(db) || !/(e2e|test)/i.test(db) ||
      url.hash || params.some(([key, value]) => key !== 'schema' || value !== 'public') ||
      params.length > 1) {
    throw new Error('E2E database safety check failed.');
  }
  return rawUrl;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    assertSafeE2eDatabase(process.env.DATABASE_URL, process.env.ALLOW_E2E_SEED);
  } catch {
    console.error('SAFETY ABORT: E2E database safety check failed.');
    process.exitCode = 1;
  }
}
