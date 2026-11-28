import assert from 'node:assert/strict';
import test from 'node:test';
import { EMPTY_NEWS_FORM, isInvalidChangedNewsVideo, newsBodyFromForm, newsRecordToForm, newsSlug } from '../lib/news-admin-model.ts';

test('slugs normalize Bosnian diacritics and punctuation', () => {
  assert.equal(newsSlug('Željezničar – utakmica!'), 'zeljeznicar-utakmica');
  assert.equal(newsSlug('Đurić & Čović'), 'duric-covic');
});

test('news form mapping retains taxonomy, schedule and related entities', () => {
  const form = newsRecordToForm({
    id: 'n1', title: 'Derbi', slug: 'derbi', content: '<p>tekst</p>', status: 'DRAFT', category: { id: 'c1' },
    tags: [{ name: 'liga' }, { name: 'derbi' }], scheduledAt: '2026-11-27T18:30:00.000Z',
    relatedMatches: [{ matchId: 'm1' }, { match: { id: 'm2' } }], relatedPlayers: [{ player: { id: 'p1' } }],
  });
  assert.equal(form.categoryId, 'c1');
  assert.equal(form.tagsCsv, 'liga, derbi');
  assert.equal(form.scheduledAt, '2026-11-27T18:30');
  assert.deepEqual(form.relatedMatchIds, ['m1', 'm2']);
  assert.deepEqual(form.relatedPlayerIds, ['p1']);
});

test('news body deduplicates tags and preserves unchanged legacy video values', () => {
  const body = newsBodyFromForm({ ...EMPTY_NEWS_FORM, title: 'Test', content: '<p>Long enough text.</p>', tagsCsv: ' Liga, derbi, Liga ', videoUrl: 'https://legacy.invalid/video' }, 'https://legacy.invalid/video');
  assert.deepEqual(body.tags, ['Liga', 'derbi']);
  assert.equal(body.slug, 'test');
  assert.equal(body.videoUrl, 'https://legacy.invalid/video');
  assert.equal(newsBodyFromForm({ ...EMPTY_NEWS_FORM, content: '<p>Sažetak &amp; sadržaj</p>' }).excerpt, 'Sažetak & sadržaj');
  assert.equal(newsBodyFromForm({ ...EMPTY_NEWS_FORM, videoUrl: '' }).videoUrl, null);
});

test('video validation accepts YouTube URLs and rejects unsafe hosts or malformed ids', () => {
  assert.equal(isInvalidChangedNewsVideo('https://youtu.be/abcdefghijk'), false);
  assert.equal(isInvalidChangedNewsVideo('https://www.youtube.com/watch?v=abcdefghijk'), false);
  assert.equal(isInvalidChangedNewsVideo('https://youtube.com.evil.test/watch?v=abcdefghijk'), true);
  assert.equal(isInvalidChangedNewsVideo('https://youtu.be/nope'), true);
  assert.equal(isInvalidChangedNewsVideo('https://old.invalid/video', 'https://old.invalid/video'), false);
});
