import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  canRevealMemberTicketQr,
  resolvePostLoginDestination,
} from '../lib/member-portal-model.ts';

const nextRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));

test('F4-6 (Q4): resolvePostLoginDestination routes Član (0 perms) to /moj-racun when next is /admin*, while honoring public next', () => {
  // Member logging in from default /prijava (next='/admin') or blocked /admin/postavke → /moj-racun
  assert.equal(resolvePostLoginDestination([], '/admin'), '/moj-racun');
  assert.equal(resolvePostLoginDestination([], '/admin/vijesti'), '/moj-racun');
  assert.equal(resolvePostLoginDestination([], '/admin/korisnici'), '/moj-racun');

  // Member logging in from public flow (/clanstvo, /ulaznice, /moj-racun) keeps public destination
  assert.equal(resolvePostLoginDestination([], '/clanstvo'), '/clanstvo');
  assert.equal(resolvePostLoginDestination([], '/ulaznice'), '/ulaznice');
  assert.equal(resolvePostLoginDestination([], '/moj-racun'), '/moj-racun');

  // Staff roles land on their dedicated desk when next is default /admin
  assert.equal(resolvePostLoginDestination(['admissions.scan'], '/admin'), '/admin/scan');
  assert.equal(resolvePostLoginDestination(['live.manage', 'matches.manage'], '/admin'), '/admin');
  assert.equal(resolvePostLoginDestination(['dashboard.read'], '/admin/postavke'), '/admin/postavke');
});

test('F4-6: canRevealMemberTicketQr only reveals QR for paid/valid tickets, never unpaid or cancelled', () => {
  assert.equal(canRevealMemberTicketQr('PAID', 'qr-123'), true);
  assert.equal(canRevealMemberTicketQr('PAID_AT_BOX_OFFICE', 'qr-123'), true);
  assert.equal(canRevealMemberTicketQr('USED', 'qr-123'), true);
  assert.equal(canRevealMemberTicketQr('RESERVED', 'qr-123'), false);
  assert.equal(canRevealMemberTicketQr('CANCELLED', 'qr-123'), false);
  assert.equal(canRevealMemberTicketQr('REFUNDED', 'qr-123'), false);
  assert.equal(canRevealMemberTicketQr('PAID', ''), false);
});

test('F4-6: /moj-racun page, PrijavaClient, and proxy.ts enforce Q4 member portal and noindex', () => {
  const pageSrc = readFileSync(resolve(nextRoot, 'app/moj-racun/page.tsx'), 'utf8');
  assert.match(pageSrc, /index:\s*false/);

  const clientSrc = readFileSync(resolve(nextRoot, 'components/member/MemberPortalClient.tsx'), 'utf8');
  assert.match(clientSrc, /\/membership\/me/);
  assert.match(clientSrc, /\/ticketing\/orders/);
  assert.match(clientSrc, /\/auth\/preferences/);
  assert.doesNotMatch(clientSrc, /\/admin\//);

  const prijavaSrc = readFileSync(resolve(nextRoot, 'app/prijava/PrijavaClient.tsx'), 'utf8');
  assert.match(prijavaSrc, /resolvePostLoginDestination/);

  const proxySrc = readFileSync(resolve(nextRoot, 'proxy.ts'), 'utf8');
  assert.match(proxySrc, /\/moj-racun/);
});

test('QR loading placeholder has a valid accessible status role', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../components/member/QrCodeImage.tsx', import.meta.url), 'utf8');
  assert.match(source, /role="status"\s+aria-label="Generisanje QR koda"/);
});
