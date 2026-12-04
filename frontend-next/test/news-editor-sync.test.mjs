import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewsEditorSync } from '../lib/news-editor-sync.ts';

test('delayed local value echoes cannot roll back newer editor input', () => {
  const sync = createNewsEditorSync('');
  sync.emitted('<h2>I</h2>');
  sync.emitted('<h2>Izvještaj</h2>');
  assert.equal(sync.shouldApply(''), false);
  assert.equal(sync.shouldApply('<h2>I</h2>'), false);
  assert.equal(sync.shouldApply('<h2>Izvještaj</h2>'), false);
});

test('a new server record or source edit can replace the editor document', () => {
  const sync = createNewsEditorSync('');
  sync.emitted('<h2>draft</h2>');
  assert.equal(sync.shouldApply('<h2>draft</h2>'), false);
  assert.equal(sync.shouldApply('<h2>loaded record</h2>'), true);
  assert.equal(sync.shouldApply('<p>source edit</p>'), true);
});
