import assert from 'node:assert/strict';
import test from 'node:test';
import { EMPTY_GALLERY_FORM, galleryBodyFromForm, galleryRecordToForm, moveGalleryPhoto, uniqueGalleryPaths } from '../lib/gallery-admin-model.ts';

test('gallery mapping and write payload trim title and normalize optional description', () => {
  assert.deepEqual(galleryRecordToForm({ id: 'g1', title: 'Kup', slug: 'kup', status: 'DRAFT', description: null }), { ...EMPTY_GALLERY_FORM, title: 'Kup' });
  assert.deepEqual(galleryBodyFromForm({ title: '  Kup  ', description: '  Album  ' }), { title: 'Kup', description: 'Album' });
  assert.equal(galleryBodyFromForm({ title: 'Album', description: '  ' }).description, null);
});

test('photo adds deduplicate existing and repeated paths without changing order', () => {
  assert.deepEqual(uniqueGalleryPaths([' a.jpg ', 'b.jpg', 'a.jpg', '', 'c.jpg'], ['b.jpg']), ['a.jpg', 'c.jpg']);
});

test('photo reorder swaps a neighbor and leaves boundary moves unchanged', () => {
  assert.deepEqual(moveGalleryPhoto(['a', 'b', 'c'], 1, -1), ['b', 'a', 'c']);
  assert.deepEqual(moveGalleryPhoto(['a', 'b', 'c'], 2, 1), ['a', 'b', 'c']);
});
