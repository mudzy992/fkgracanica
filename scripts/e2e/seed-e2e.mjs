#!/usr/bin/env node
/**
 * F5-2 — Deterministic E2E Fixture Seeder (PostgreSQL via Prisma 7 adapter-pg).
 *
 * Runs AFTER `SEED_DEMO=1 npm run db:seed` against the isolated E2E PostgreSQL
 * database (docker-compose.e2e.yml). Refuses to run unless the database URL
 * clearly targets an E2E/test database AND ALLOW_E2E_SEED=1 is set.
 *
 * Seeds idempotently:
 *  1. Deterministic users for all 6 RBAC roles (Administrator, Moderator,
 *     Writer, Komentator, Redar, Član) + a second fresh Član without active
 *     membership for Monri membership checkout E2E.
 *  2. Monri test-mode gateway settings (deterministic merchantKey / authKey)
 *     plus online membership & ticketing flags enabled.
 *  3. One LIVE match (Round 14, status=LIVE) for Match Center realtime &
 *     Komentator desk E2E.
 *  4. Active Membership + MembershipCard + Paid TicketOrder with deterministic
 *     128-bit QR ticket (`ticket_e2e00000000000000000000000000001`) for
 *     `/moj-racun` and Redar scanner E2E.
 */

import { assertSafeE2eDatabase } from './assert-safe-database.mjs';
import { readFile } from 'node:fs/promises';

const E2E_PASSWORD = process.env.E2E_PASSWORD ?? 'E2ePassword123!';
const E2E_MONRI_MERCHANT_KEY =
  process.env.E2E_MONRI_MERCHANT_KEY ?? 'e2e-monri-merchant-key-0123456789';
const E2E_MONRI_AUTH_KEY =
  process.env.E2E_MONRI_AUTH_KEY ?? 'e2e-monri-auth-token-0123456789';
const E2E_TICKET_QR =
  process.env.E2E_TICKET_QR ?? 'ticket_e2e00000000000000000000000000001';
const E2E_CARD_QR =
  process.env.E2E_CARD_QR ?? 'member_e2e00000000000000000000000000001';

const ROLE_ACCOUNTS = [
  {
    email: 'admin@e2e.fkgracanica.test',
    firstName: 'E2E',
    lastName: 'Administrator',
    roleName: 'Administrator',
  },
  {
    email: 'moderator@e2e.fkgracanica.test',
    firstName: 'E2E',
    lastName: 'Moderator',
    roleName: 'Moderator',
  },
  {
    email: 'writer@e2e.fkgracanica.test',
    firstName: 'E2E',
    lastName: 'Writer',
    roleName: 'Writer',
  },
  {
    email: 'komentator@e2e.fkgracanica.test',
    firstName: 'E2E',
    lastName: 'Komentator',
    roleName: 'Komentator',
  },
  {
    email: 'redar@e2e.fkgracanica.test',
    firstName: 'E2E',
    lastName: 'Redar',
    roleName: 'Redar',
  },
  {
    email: 'clan@e2e.fkgracanica.test',
    firstName: 'E2E',
    lastName: 'Član Aktivni',
    roleName: 'Član',
  },
  {
    email: 'clan-novi@e2e.fkgracanica.test',
    firstName: 'E2E',
    lastName: 'Član Novi',
    roleName: 'Član',
  },
];

// Opt-in only for the isolated visual stack; never touches production data.
async function seedVisualFixtures(prisma, usersByEmail, scheduledMatch) {
  const base = `http://127.0.0.1:${process.env.E2E_BACKEND_PORT ?? '3000'}/api/v1`;
  let asset = await prisma.mediaAsset.findUnique({ where: { id: 'e2e-visual-asset' } });
  if (!asset || !(await fetch(`${base}/uploads/files/${asset.originalPath}`)).ok) {
    const login = await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'admin@e2e.fkgracanica.test', password: E2E_PASSWORD }) });
    if (!login.ok) throw new Error('Visual fixture login failed');
    const { accessToken } = await login.json();
    const data = new FormData();
    data.append('file', new Blob([await readFile('frontend-next/public/assets/hero.png')], { type: 'image/png' }), 'e2e-visual.png');
    const upload = await fetch(`${base}/upload`, { method: 'POST', headers: { Authorization: `Bearer ${accessToken}` }, body: data });
    if (!upload.ok) throw new Error('Visual fixture image upload failed');
    const image = await upload.json();
    asset = await prisma.mediaAsset.upsert({ where: { id: 'e2e-visual-asset' }, create: { id: 'e2e-visual-asset', filename: image.filename, originalPath: image.path, thumbPath: image.thumbPath, mediumPath: image.mediumPath, mimeType: image.mimeType, size: image.size }, update: { filename: image.filename, originalPath: image.path, thumbPath: image.thumbPath, mediumPath: image.mediumPath, mimeType: image.mimeType, size: image.size } });
  }
  const image = asset.originalPath;
  const own = await prisma.club.findFirstOrThrow({ where: { isOwnClub: true } });
  const editionId = scheduledMatch.seasonCompetitionId;
  for (let i = 1; i <= 10; i++) {
    const id = `e2e-visual-club-${i}`;
    const clubData = { name: `E2E klub ${String(i).padStart(2, '0')}`, slug: id, city: 'Gračanica', crestPath: image };
    await prisma.club.upsert({ where: { id }, create: { id, ...clubData }, update: clubData });
    await prisma.seasonClub.upsert({ where: { seasonCompetitionId_clubId: { seasonCompetitionId: editionId, clubId: id } }, create: { seasonCompetitionId: editionId, clubId: id }, update: {} });
  }
  for (let i = 1; i <= 5; i++) {
    const id = `e2e-visual-player-${i}`;
    const data = { firstName: `Igrač ${i}`, lastName: 'E2E', number: 30 + i, clubId: own.id, isActive: true, position: i === 1 ? 'GK' : i <= 3 ? 'MID' : 'FWD', photoPath: image, bio: '<p>Testna biografija člana prvog tima.</p>' };
    await prisma.player.upsert({ where: { id }, create: { id, ...data }, update: data });
    await prisma.playerStatistics.upsert({ where: { playerId_seasonCompetitionId: { playerId: id, seasonCompetitionId: editionId } }, create: { playerId: id, seasonCompetitionId: editionId, appearances: 12, goals: i, assists: 2, minutes: 780 }, update: { appearances: 12, goals: i, assists: 2, minutes: 780 } });
  }
  const states = ['FINISHED', 'FINISHED', 'POSTPONED', 'HALFTIME', 'CANCELLED'];
  for (let i = 0; i < states.length; i++) {
    const id = `e2e-visual-match-${i}`;
    const data = { seasonCompetitionId: editionId, homeClubId: `e2e-visual-club-${i * 2 + 1}`, awayClubId: `e2e-visual-club-${i * 2 + 2}`, scheduledAt: new Date(Date.UTC(2026, 10, i + 1, 15)), status: states[i], homeScore: i % 3, awayScore: 1, venue: 'E2E stadion' };
    await prisma.match.upsert({ where: { id }, create: { id, ...data }, update: data });
  }
  const gallery = await prisma.gallery.upsert({ where: { slug: 'e2e-vizualni-album' }, create: { slug: 'e2e-vizualni-album', title: 'E2E foto album', description: '<p>Fotografije za vizualni test.</p>', status: 'PUBLISHED' }, update: { status: 'PUBLISHED' } });
  for (let i = 0; i < 12; i++) {
    const id = `e2e-visual-photo-${i}`;
    const data = { galleryId: gallery.id, path: image, caption: `E2E fotografija ${i + 1}`, sortOrder: i };
    await prisma.galleryPhoto.upsert({ where: { id }, create: { id, ...data }, update: data });
  }
  const authorId = usersByEmail.get('clan@e2e.fkgracanica.test').id;
  for (let i = 0; i < 6; i++) {
    const slug = `e2e-vizualna-vijest-${i}`;
    const data = { title: `E2E vijest ${i + 1}`, excerpt: 'Testni izvještaj s utakmice.', content: '<p>Testni sadržaj vijesti o klubu i utakmici.</p>', status: 'PUBLISHED', publishedAt: new Date(Date.UTC(2026, 11, 1, 12, i)), coverPath: image, galleryId: gallery.id, authorId };
    const news = await prisma.news.upsert({ where: { slug }, create: { slug, ...data }, update: data });
    if (i === 0) for (let j = 1; j <= 2; j++) {
      const id = `e2e-visual-comment-${j}`;
      await prisma.comment.upsert({ where: { id }, create: { id, newsId: news.id, userId: authorId, content: `E2E komentar ${j}` }, update: { content: `E2E komentar ${j}` } });
    }
  }
  for (const tier of ['GENERAL', 'GOLD', 'SILVER', 'BRONZE', 'PARTNER']) for (let i = 1; i <= 4; i++) {
    const id = `e2e-visual-sponsor-${tier}-${i}`; const data = { name: `E2E ${tier} partner ${i}`, tier, sortOrder: i, logoPath: image };
    await prisma.sponsor.upsert({ where: { id }, create: { id, ...data }, update: data });
  }
  for (let i = 1; i <= 10; i++) {
    const id = `e2e-visual-heritage-${i}`;
    const entry = { name: `E2E legenda ${String(i).padStart(2, '0')}`, role: i % 2 ? 'Igrač' : 'Trener', years: '2000–2010', bio: 'Testni opis klupske legende.', imagePath: image };
    await prisma.hallOfFameEntry.upsert({ where: { id }, create: { id, ...entry }, update: entry });
    const event = { year: 1950 + i * 5, title: `E2E događaj ${i}`, description: '<p>Testna stavka historije kluba.</p>', sortOrder: i, imagePath: image };
    await prisma.clubTimelineEvent.upsert({ where: { id }, create: { id, ...event }, update: event });
    if (i <= 6) {
      const trophy = { name: `E2E trofej ${i}`, year: 2000 + i, competition: 'Testno takmičenje', description: '<p>Testni trofej.</p>', imagePath: image };
      await prisma.trophy.upsert({ where: { id }, create: { id, ...trophy }, update: trophy });
      const item = { title: `E2E eksponat ${i}`, category: ['jersey', 'photo', 'trophy'][i % 3], year: 1990 + i, description: 'Testni muzejski eksponat.', imagePath: image };
      await prisma.museumItem.upsert({ where: { id }, create: { id, ...item }, update: item });
    }
  }
}

async function main() {
  // Validate before loading Prisma or constructing an adapter/client.
  const databaseUrl = assertSafeE2eDatabase(process.env.DATABASE_URL, process.env.ALLOW_E2E_SEED);
  const [{ default: bcrypt }, { PrismaPg }, { PrismaClient }] = await Promise.all([
    import('bcrypt'),
    import('@prisma/adapter-pg'),
    import('@prisma/client'),
  ]);
  const adapter = new PrismaPg({ connectionString: databaseUrl, max: 5 });
  const prisma = new PrismaClient({ adapter });

  try {
    const passwordHash = await bcrypt.hash(E2E_PASSWORD, 10);

    // 1. Deterministic users for all 6 roles
    const roles = await prisma.role.findMany();
    const roleByName = new Map(roles.map((r) => [r.name, r]));
    const usersByEmail = new Map();

    for (const acc of ROLE_ACCOUNTS) {
      const role = roleByName.get(acc.roleName);
      if (!role) {
        throw new Error(
          `Role "${acc.roleName}" not found in DB. Run backend RBAC/demo seed first.`,
        );
      }

      const user = await prisma.user.upsert({
        where: { email: acc.email },
        create: {
          email: acc.email,
          passwordHash,
          firstName: acc.firstName,
          lastName: acc.lastName,
          isActive: true,
        },
        update: {
          passwordHash,
          firstName: acc.firstName,
          lastName: acc.lastName,
          isActive: true,
          deletedAt: null,
        },
      });

      await prisma.userRole.deleteMany({ where: { userId: user.id } });
      await prisma.userRole.create({
        data: { userId: user.id, roleId: role.id },
      });

      usersByEmail.set(acc.email, user);
    }

    // 2. Enable Monri test mode + membership & ticketing online checkout
    const e2eSettings = [
      { key: 'payments.monri.enabled', value: 'true', scope: 'PRIVATE', type: 'BOOLEAN' },
      { key: 'payments.monri.mode', value: 'test', scope: 'PRIVATE', type: 'STRING' },
      { key: 'payments.monri.merchantKey', value: E2E_MONRI_MERCHANT_KEY, scope: 'PRIVATE', type: 'STRING' },
      { key: 'payments.monri.authenticationKey', value: E2E_MONRI_AUTH_KEY, scope: 'PRIVATE', type: 'STRING' },
      { key: 'membership.onlineEnabled', value: 'true', scope: 'PUBLIC', type: 'BOOLEAN' },
      { key: 'membership.annualPrice', value: '50', scope: 'PUBLIC', type: 'NUMBER' },
      { key: 'ticketing.onlineEnabled', value: 'true', scope: 'PUBLIC', type: 'BOOLEAN' },
      { key: 'ticketing.boxOfficeEnabled', value: 'true', scope: 'PUBLIC', type: 'BOOLEAN' },
      { key: 'ticketing.stadiumCapacity', value: '3000', scope: 'PUBLIC', type: 'NUMBER' },
      {
        key: 'ticketing.categories',
        value: JSON.stringify([
          { id: 'cat-zapad', label: 'Zapadna tribina', price: 10, isActive: true },
          { id: 'cat-vip', label: 'VIP loža', price: 25, isActive: true },
        ]),
        scope: 'PUBLIC',
        type: 'JSON',
      },
    ];

    for (const setting of e2eSettings) {
      await prisma.setting.upsert({
        where: { key: setting.key },
        create: {
          key: setting.key,
          value: setting.value,
          scope: setting.scope,
          type: setting.type,
        },
        update: { value: setting.value },
      });
    }

    // 3. Ensure one LIVE match + one upcoming SCHEDULED match exist
    const scheduledMatch = await prisma.match.findFirst({
      where: { status: 'SCHEDULED' },
      orderBy: { scheduledAt: 'asc' },
    });
    if (!scheduledMatch) {
      throw new Error('Expected at least one SCHEDULED match from SEED_DEMO=1.');
    }

    const round14 = await prisma.round.upsert({
      where: {
        seasonCompetitionId_number: {
          seasonCompetitionId: scheduledMatch.seasonCompetitionId,
          number: 14,
        },
      },
      create: {
        seasonCompetitionId: scheduledMatch.seasonCompetitionId,
        number: 14,
        name: '14. kolo (E2E Live)',
      },
      update: {},
    });

    let liveMatch = await prisma.match.findFirst({
      where: {
        seasonCompetitionId: scheduledMatch.seasonCompetitionId,
        roundId: round14.id,
      },
    });

    if (!liveMatch) {
      liveMatch = await prisma.match.create({
        data: {
          seasonCompetitionId: scheduledMatch.seasonCompetitionId,
          homeClubId: scheduledMatch.homeClubId,
          awayClubId: scheduledMatch.awayClubId,
          roundId: round14.id,
          scheduledAt: new Date(),
          venue: 'Stadion Luke (E2E Live)',
          status: 'LIVE',
          homeScore: 1,
          awayScore: 0,
          minute: 23,
          matchPeriod: 'FIRST_HALF',
          clockStartedAt: new Date(Date.now() - 23 * 60 * 1000),
        },
      });
    } else {
      liveMatch = await prisma.match.update({
        where: { id: liveMatch.id },
        data: {
          status: 'LIVE',
          homeScore: 1,
          awayScore: 0,
          minute: 23,
          matchPeriod: 'FIRST_HALF',
          venue: 'Stadion Luke (E2E Live)',
        },
      });
    }

    // Matrix legal pages are CMS-managed, not hardcoded Next routes. The demo
    // seed only creates home; add clearly synthetic published pages in this
    // isolated E2E database so their rendering and axe scans are meaningful.
    for (const [slug, title] of [['privatnost', 'E2E test privatnosti'], ['uslovi', 'E2E test uslova']]) {
      await prisma.cmsPage.upsert({
        where: { slug },
        create: { slug, title, status: 'PUBLISHED' },
        update: { title, status: 'PUBLISHED' },
      });
    }

    if (process.env.E2E_VISUAL_FIXTURES === '1') await seedVisualFixtures(prisma, usersByEmail, scheduledMatch);

    // 4. Deterministic ACTIVE membership + card + PAID ticket for clan@e2e.fkgracanica.test
    const memberUser = usersByEmail.get('clan@e2e.fkgracanica.test');
    const now = new Date();
    const nextYear = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

    let activeMembership = await prisma.membership.findFirst({
      where: { userId: memberUser.id, status: 'ACTIVE' },
      include: { card: true },
    });
    if (!activeMembership) {
      activeMembership = await prisma.membership.create({
        data: {
          userId: memberUser.id,
          status: 'ACTIVE',
          startDate: now,
          endDate: nextYear,
          card: {
            create: {
              cardNumber: 'FKG-E2E-0001',
              qrCode: E2E_CARD_QR,
            },
          },
        },
        include: { card: true },
      });
    }

    // Clean any leftover membership for clan-novi so Monri join E2E is repeatable
    const freshMember = usersByEmail.get('clan-novi@e2e.fkgracanica.test');
    await prisma.membership.deleteMany({ where: { userId: freshMember.id } });

    // Reset to the actual Prisma paid TicketStatus accepted by the admission scanner.
    const existingTicket = await prisma.ticket.findUnique({
      where: { qrCode: E2E_TICKET_QR },
    });
    if (existingTicket) {
      await prisma.ticket.update({
        where: { id: existingTicket.id },
        data: { status: 'PAID_AT_BOX_OFFICE', matchId: scheduledMatch.id },
      });
    } else {
      const order = await prisma.ticketOrder.create({
        data: {
          userId: memberUser.id,
          total: 10,
          status: 'paid',
          tickets: {
            create: [
              {
                matchId: scheduledMatch.id,
                category: 'Zapadna tribina',
                price: 10,
                qrCode: E2E_TICKET_QR,
                status: 'PAID_AT_BOX_OFFICE',
              },
            ],
          },
        },
      });
      console.log(`Created E2E paid TicketOrder=${order.id} with QR=${E2E_TICKET_QR}`);
    }

    console.log(
      JSON.stringify(
        {
          ok: true,
          rolesSeeded: ROLE_ACCOUNTS.map((a) => ({ email: a.email, role: a.roleName })),
          liveMatchId: liveMatch.id,
          scheduledMatchId: scheduledMatch.id,
          activeMembershipId: activeMembership.id,
          redarTestTicketQr: E2E_TICKET_QR,
        },
        null,
        2,
      ),
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(() => {
  // Prisma errors can contain URLs and seed values; do not log them.
  console.error('E2E seed failed (details suppressed to protect credentials).');
  process.exit(1);
});
