import test from 'node:test';
import assert from 'node:assert/strict';
import { safePublicBodyPreview } from '../lib/public-diagnostic.ts';

test('parser rejection preview retains public schema only and never logs arbitrary content', () => {
  const body = JSON.stringify({club:{id:'private-user-id',name:'Test Person',slug:'secret-token',email:'person@example.test', message:'phone +387000000'},stadium:null,players:[{id:'42'}], 'leaky-key-user@example.test':'secret'});
  const preview = safePublicBodyPreview(body);
  assert.match(preview, /"club":\{"id":"\[redacted\]"/);
  assert.match(preview, /"stadium":null/);
  assert.doesNotMatch(preview, /private-user-id|Test Person|secret|person@|phone|leaky-key|42/);
  assert.ok(preview.length <= 200);
  assert.equal(safePublicBodyPreview('bad json token=private'), '[unparseable body redacted]');
  assert.equal(safePublicBodyPreview(''), '[empty]');
});
