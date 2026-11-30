import assert from 'node:assert/strict';
import test from 'node:test';
import {
  IMMUTABLE_UPLOAD_CACHE_CONTROL,
  REVALIDATING_UPLOAD_CACHE_CONTROL,
  isImmutableOriginalUpload,
  isPublicUploadRead,
  uploadCacheControlFor,
} from '../lib/bff-upload-cache.ts';

const UUID_V4 = '550e8400-e29b-41d4-a716-446655440000';
const UUID_V1 = '550e8400-e29b-11d4-a716-446655440000';

test('F-DAT-002: strict UUIDv4 filenames directly under originals/ receive 1-year immutable Cache-Control', () => {
  for (const ext of ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'WEBP']) {
    const path = ['uploads', 'files', 'originals', `${UUID_V4}.${ext}`];
    assert.equal(isPublicUploadRead('GET', path), true);
    assert.equal(isImmutableOriginalUpload(path), true);
    assert.equal(uploadCacheControlFor('GET', path, 200), IMMUTABLE_UPLOAD_CACHE_CONTROL);
    assert.equal(uploadCacheControlFor('HEAD', path, 304), IMMUTABLE_UPLOAD_CACHE_CONTROL);
  }
});

test('F-DAT-002: thumbs/, medium/, non-UUID/seeded, UUIDv1, nested, and disallowed extensions use max-age=86400 SWR=604800', () => {
  const nonImmutablePaths = [
    ['uploads', 'files', 'thumbs', `${UUID_V4}.webp`],
    ['uploads', 'files', 'medium', `${UUID_V4}.webp`],
    ['uploads', 'files', 'originals', 'club-logo.webp'],
    ['uploads', 'files', 'originals', 'seeded-hero.jpg'],
    ['uploads', 'files', 'originals', `${UUID_V1}.webp`],
    ['uploads', 'files', 'originals', `${UUID_V4}.svg`],
    ['uploads', 'files', 'originals', 'nested', `${UUID_V4}.webp`],
    ['uploads', 'files', 'apk', 'app-release.apk'],
  ];

  for (const path of nonImmutablePaths) {
    assert.equal(isPublicUploadRead('GET', path), true, `expected upload read for ${path.join('/')}`);
    assert.equal(isImmutableOriginalUpload(path), false, `must not be immutable: ${path.join('/')}`);
    assert.equal(
      uploadCacheControlFor('GET', path, 200),
      REVALIDATING_UPLOAD_CACHE_CONTROL,
      `expected revalidating cache for ${path.join('/')}`,
    );
  }
});

test('F-DAT-002: non-upload routes, mutating methods, and error responses stay no-store', () => {
  const uuidOriginal = ['uploads', 'files', 'originals', `${UUID_V4}.webp`];
  assert.equal(uploadCacheControlFor('POST', uuidOriginal, 200), 'no-store');
  assert.equal(uploadCacheControlFor('GET', uuidOriginal, 404), 'no-store');
  assert.equal(uploadCacheControlFor('GET', uuidOriginal, 500), 'no-store');
  assert.equal(uploadCacheControlFor('GET', ['public', 'ping'], 200), 'no-store');
  assert.equal(uploadCacheControlFor('GET', ['uploads', 'files'], 200), 'no-store');
});
