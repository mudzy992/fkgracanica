import test from 'node:test';
import assert from 'node:assert/strict';
import { formatReleaseSize, MAX_APK_SIZE_BYTES, releaseStatusLabel, validReleaseDraft } from '../lib/app-releases-admin-model.ts';

const apk = { apkPath: 'app-releases/2026/11/release.apk', apkSha256: 'a'.repeat(64), apkSizeBytes: 2048 };
test('app release creation requires valid version codes and uploaded APK metadata', () => {
  assert.equal(validReleaseDraft({ version: '1.2.0', versionCode: '12', minSupportedVersionCode: 8, apk }), true);
  assert.equal(validReleaseDraft({ version: '  ', versionCode: 12, minSupportedVersionCode: 8, apk }), false);
  assert.equal(validReleaseDraft({ version: '1.2', versionCode: '1.2', minSupportedVersionCode: 1, apk }), false);
  assert.equal(validReleaseDraft({ version: '1.2', versionCode: 12, minSupportedVersionCode: 0, apk }), false);
  assert.equal(validReleaseDraft({ version: '1.2', versionCode: 12, minSupportedVersionCode: 8, apk: { ...apk, apkSha256: 'bad' } }), false);
  assert.equal(MAX_APK_SIZE_BYTES, 200 * 1024 * 1024);
});
test('app release labels and file sizes are human readable', () => {
  assert.equal(releaseStatusLabel('PUBLISHED'), 'Objavljeno');
  assert.equal(releaseStatusLabel('RETIRED'), 'Povučeno');
  assert.equal(releaseStatusLabel('DRAFT'), 'Nacrt');
  assert.equal(formatReleaseSize(2048), '2 KB');
  assert.equal(formatReleaseSize(1024 * 1024), '1.0 MB');
  assert.equal(formatReleaseSize(0), '—');
});
