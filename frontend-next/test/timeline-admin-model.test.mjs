import assert from 'node:assert/strict';
import test from 'node:test';
import { EMPTY_TIMELINE_FORM, isValidTimelineYear, moveTimelineEvent, timelineBodyFromForm, timelineRecordToForm } from '../lib/timeline-admin-model.ts';

test('timeline event mapping retains historical content and normalizes optional values', () => {
  assert.deepEqual(timelineRecordToForm({ id: 'e1', year: 1952, title: 'Osnovan klub' }), { ...EMPTY_TIMELINE_FORM, year: '1952', title: 'Osnovan klub' });
  assert.deepEqual(timelineBodyFromForm({ year: '1952', title: '  Osnovan klub  ', description: ' ', imagePath: '' }), { year: 1952, title: 'Osnovan klub', description: null, imagePath: null });
});

test('timeline years match backend range and integer validation', () => {
  assert.equal(isValidTimelineYear('1850'), true);
  assert.equal(isValidTimelineYear('2200'), true);
  assert.equal(isValidTimelineYear('1800'), false);
  assert.equal(isValidTimelineYear('2201'), false);
  assert.equal(isValidTimelineYear('1952.3'), false);
});

test('timeline ordering swaps one neighbor and keeps boundaries intact', () => {
  assert.deepEqual(moveTimelineEvent(['a', 'b', 'c'], 1, -1), ['b', 'a', 'c']);
  assert.deepEqual(moveTimelineEvent(['a', 'b'], 1, 1), ['a', 'b']);
});
