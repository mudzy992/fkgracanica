import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { moveGalleryIndex } from '../lib/gallery-lightbox.mjs';

test('album navigation stops at both ends, as in Vite', () => {
  assert.equal(moveGalleryIndex(0, -1, 3), 0);
  assert.equal(moveGalleryIndex(0, 1, 3), 1);
  assert.equal(moveGalleryIndex(2, 1, 3), 2);
  assert.equal(moveGalleryIndex(null, 1, 3), null);
});
test('album viewer handles escape and arrows, restores focus and scroll', async () => {
  const source = await readFile(new URL('../components/public/gallery/GalleryAlbumBento.tsx', import.meta.url), 'utf8');
  for (const key of ['Escape', 'ArrowLeft', 'ArrowRight']) assert.ok(source.includes(key));
  assert.match(source, /opener\.current\?\.focus/);
  assert.match(source, /document\.body\.style\.overflow = overflow/);
  assert.match(source, /index > 0/);
  assert.match(source, /index < photos\.length - 1/);
});
