import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { mediaUrl } from '../lib/media-url.ts';

const inventory = JSON.parse(await readFile(new URL('./fixtures/vite-final-inventory.json', import.meta.url), 'utf8'));
const legacyTypes = inventory.widgetTypes;
const nextRenderer = await readFile(new URL('../components/public/CmsPageSections.tsx', import.meta.url), 'utf8');

test('every legacy CMS widget type (all 17) has an explicit Next rendering policy', () => {
  assert.equal(legacyTypes.length, 17);
  for (const type of legacyTypes) {
    assert.ok(nextRenderer.includes(`'${type}'`) || nextRenderer.includes(`\`${type}\``), `Next renderer is missing ${type}`);
  }
});

test('CMS-rendered HTML goes through SafeCmsHtml and all CMS URLs use SafeLink/safeCmsHref', () => {
  assert.match(nextRenderer, /<SafeCmsHtml html=/);
  assert.doesNotMatch(nextRenderer, /dangerouslySetInnerHTML/);
  assert.doesNotMatch(nextRenderer, /JSON\.stringify\(config/);
  assert.doesNotMatch(nextRenderer, /<Link\s+href=\{configString\(/);
  assert.match(nextRenderer, /Unsupported widget types are intentionally omitted/);
});

test('mediaUrl rejects javascript:, data:, vbscript:, protocol-relative, and directory traversal paths', () => {
  assert.equal(mediaUrl('javascript:alert(1)'), undefined);
  assert.equal(mediaUrl('data:text/html,<script>alert(1)</script>'), undefined);
  assert.equal(mediaUrl('vbscript:msgbox(1)'), undefined);
  assert.equal(mediaUrl('//evil.tld/img.png'), undefined);
  assert.equal(mediaUrl('../../etc/passwd'), undefined);
  assert.equal(mediaUrl('originals/ok.jpg', 'medium'), '/api/backend/uploads/files/medium/ok.webp');
  assert.equal(mediaUrl('https://cdn.example.ba/img.webp'), 'https://cdn.example.ba/img.webp');
});


test('PageRenderer preserves Vite section wrappers, CTA surface and dividers', () => {
  assert.match(nextRenderer, /ordered\.map\(async \(section, index\)/);
  assert.match(nextRenderer, /index > 0 && section\.widgetType !== 'hero'/);
  assert.match(nextRenderer, /h-px bg-gradient-to-r from-transparent via-primary\/25 to-transparent/);
  assert.match(nextRenderer, /relative scroll-mt-20/);
  assert.match(nextRenderer, /section\.widgetType\.includes\('cta'\)/);
});
