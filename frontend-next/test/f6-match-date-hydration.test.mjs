import test from 'node:test';
import assert from 'node:assert/strict';
import { matchDateLabels } from '../lib/match-date-server.ts';

test('match dates are fixed to Sarajevo across server timezones, in both languages', () => {
  const original = process.env.TZ;
  try {
    for (const iso of ['2026-01-15T14:00:00Z', '2026-07-15T14:00:00Z']) {
      process.env.TZ = 'UTC';
      const utc = matchDateLabels(iso);
      process.env.TZ = 'America/Los_Angeles';
      assert.deepEqual(matchDateLabels(iso), utc);
      assert.ok(utc.bs);
      assert.ok(utc.en);
      assert.match(utc.bs, iso.includes('-01-') ? /15:00/ : /16:00/);
      assert.match(utc.en, iso.includes('-01-') ? /15:00/ : /16:00/);
    }
    assert.deepEqual(matchDateLabels('invalid'), { bs: '', en: '' });
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
});
