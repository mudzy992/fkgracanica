import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SETTINGS_GROUPS,
  isInvalidChangedYouTubeUrl,
  settingsFieldKeys,
  settingsModuleBlockReason,
} from '../lib/settings-model.ts';

test('settings groups keep scope, hide ticketing-managed values and retain registered fields', () => {
  const values = {
    'club.name': 'FK Gračanica', 'club.crestUrl': '', 'modules.news': 'true',
    'ticketing.stadiumCapacity': '5000', 'payments.provider': 'monri',
    'smtp.host': 'mail.example.test', 'upload.maxSizeMb': '10',
  };
  const identity = SETTINGS_GROUPS.find((group) => group.id === 'identity');
  const smtp = SETTINGS_GROUPS.find((group) => group.id === 'smtp');
  assert.deepEqual(settingsFieldKeys(values, identity), ['club.name', 'club.crestUrl']);
  assert.deepEqual(settingsFieldKeys(values, smtp), ['smtp.host']);
});

test('module toggles respect dependency rules', () => {
  assert.match(settingsModuleBlockReason('modules.competitions', false, { 'feature.live': 'true' }), /Isključite prvo/);
  assert.match(settingsModuleBlockReason('feature.live', true, { 'modules.competitions': 'false' }), /Uključite prvo/);
  assert.equal(settingsModuleBlockReason('feature.live', true, { 'modules.competitions': 'true' }), null);
});

test('changed pre-match URL accepts supported YouTube formats, blank and unchanged legacy links only', () => {
  const id = 'abcdefghijk';
  assert.equal(isInvalidChangedYouTubeUrl(`https://www.youtube.com/watch?v=${id}`, ''), false);
  assert.equal(isInvalidChangedYouTubeUrl(`https://youtu.be/${id}`, ''), false);
  assert.equal(isInvalidChangedYouTubeUrl('', 'legacy-invalid-value'), false);
  assert.equal(isInvalidChangedYouTubeUrl('legacy-invalid-value', 'legacy-invalid-value'), false);
  assert.equal(isInvalidChangedYouTubeUrl('https://youtube.com.evil.test/watch?v=abcdefghijk', ''), true);
  assert.equal(isInvalidChangedYouTubeUrl('https://youtu.be/short', ''), true);
});
