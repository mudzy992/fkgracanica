import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  canSendNewsletterCampaign,
  visibleCommunicationsTabs,
} from '../lib/communications-admin-model.ts';

const nextRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));

test('F4-2: Moderator without settings.read can send newsletter campaigns (F-RBAC-003 fixed) and never sees EmailLog tab', () => {
  // Moderator: has newsletter.read, newsletter.manage, contact.read; NO settings.read
  const modPerms = ['contact.read', 'newsletter.read', 'newsletter.manage', 'dashboard.read'];
  assert.deepEqual(visibleCommunicationsTabs(modPerms), ['contact', 'newsletter']);

  // Sending MUST be enabled for Moderator even though settings.read is false (backend enforces blastEnabled)
  assert.equal(
    canSendNewsletterCampaign({
      canManage: true,
      canReadSettings: false,
      blastEnabledSetting: undefined,
      settingsLoading: false,
      isPending: false,
    }),
    true,
  );

  // Administrator WITH settings.read: sees email-log tab and honors blastEnabledSetting
  const adminPerms = [...modPerms, 'settings.read'];
  assert.deepEqual(visibleCommunicationsTabs(adminPerms), ['contact', 'newsletter', 'email-log']);
  assert.equal(
    canSendNewsletterCampaign({
      canManage: true,
      canReadSettings: true,
      blastEnabledSetting: 'false',
      settingsLoading: false,
      isPending: false,
    }),
    false,
  );
  assert.equal(
    canSendNewsletterCampaign({
      canManage: true,
      canReadSettings: true,
      blastEnabledSetting: 'true',
      settingsLoading: false,
      isPending: false,
    }),
    true,
  );

  // Read-only newsletter user cannot send
  assert.equal(
    canSendNewsletterCampaign({
      canManage: false,
      canReadSettings: false,
      blastEnabledSetting: undefined,
      settingsLoading: false,
      isPending: false,
    }),
    false,
  );
});

test('F4-2: ModeratorDashboard and EmailLogPanel exist with strict permission gating and zero settings.read leakage', () => {
  const modDash = readFileSync(
    resolve(nextRoot, 'components/admin/dashboards/ModeratorDashboard.tsx'),
    'utf8',
  );
  assert.match(modDash, /\/dashboard\/kpis/);
  assert.doesNotMatch(modDash, /\/settings\/private|\/audit|\/email-log/);

  const emailLogPanel = readFileSync(
    resolve(nextRoot, 'components/admin/communications/EmailLogPanel.tsx'),
    'utf8',
  );
  assert.match(emailLogPanel, /\/email-log/);

  const newsletterTabs = readFileSync(
    resolve(nextRoot, 'components/admin/communications/NewsletterTabs.tsx'),
    'utf8',
  );
  assert.doesNotMatch(newsletterTabs, /Slanje je iz sigurnosnih\s+razloga onemogućeno/);
});
