import assert from 'node:assert/strict';
import test from 'node:test';
import { buildMediaFolderTree, formatMediaSize, mediaQueryString } from '../lib/media-admin-model.ts';

test('media folders are organized into nested name-sorted trees', () => {
  const tree = buildMediaFolderTree([
    { id: 'child-b', name: 'B', parentId: 'root' },
    { id: 'root', name: 'Korijen', parentId: null },
    { id: 'root-b', name: 'Arhiva', parentId: null },
    { id: 'child-a', name: 'A', parentId: 'root' },
  ]);
  assert.deepEqual(tree.map((folder) => folder.id), ['root-b', 'root']);
  assert.deepEqual(tree[1].children.map((folder) => folder.id), ['child-a', 'child-b']);
});

test('asset search is global while folder filtering and pagination remain encoded', () => {
  assert.equal(mediaQueryString({ page: 2, limit: 24, folderId: 'f 1' }), 'page=2&limit=24&folderId=f+1');
  assert.equal(mediaQueryString({ page: 1, limit: 24, folderId: 'ignored', search: ' grb ' }), 'page=1&limit=24&folderId=ignored&search=grb');
  assert.equal(mediaQueryString({ page: 1, limit: 24, search: 'grb' }), 'page=1&limit=24&search=grb');
});

test('media sizes format in bytes, kilobytes and megabytes', () => {
  assert.equal(formatMediaSize(800), '800 B');
  assert.equal(formatMediaSize(2048), '2 KB');
  assert.match(formatMediaSize(1_572_864), /1,5 MB|1\.5 MB/);
});
