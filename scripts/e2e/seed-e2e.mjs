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

import bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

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

function assertSafeE2eDatabase() {
  if (process.env.ALLOW_E2E_SEED !== '1') {
    throw new Error('Refusing to seed E2E fixtures without ALLOW_E2E_SEED=1');
  }
  const rawUrl = process.env.DATABASE_URL?.trim();
  if (!rawUrl) {
    throw new Error('DATABASE_URL is required for E2E seed.');
  }
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'postgresql:' && parsed.protocol !== 'postgres:') {
    throw new Error(`Expected PostgreSQL DATABASE_URL, got ${parsed.protocol}`);
  }
  const dbName = parsed.pathname.replace(/^\//, '').toLowerCase();
  const host = parsed.hostname.toLowerCase();
  const isLocalHost = host === '127.0.0.1' || host === 'localhost' || host === 'postgres';
  const isTestDb = dbName.includes('e2e') || dbName.includes('test');
  if (!isLocalHost || !isTestDb) {
    throw new Error(
      `SAFETY ABORT: Refusing to run E2E seed against non-test target host="${host}" db="${dbName}".`,
    );
  }
  return rawUrl;
}

async function main() {
  const databaseUrl = assertSafeE2eDatabase();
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
          { id: 'cat-zapad', name: 'Zapadna tribina', price: 10, capacity: 1500 },
          { id: 'cat-vip', name: 'VIP loža', price: 25, capacity: 200 },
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

main().catch((err) => {
  console.error('E2E seed failed:', err);
  process.exit(1);
});
