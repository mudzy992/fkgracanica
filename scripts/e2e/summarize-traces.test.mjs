import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

test('trace summary allowlists paths and omits request data and credentials', () => {
  const code = `
import importlib.util, json, tempfile, zipfile
s=importlib.util.spec_from_file_location('summary','scripts/e2e/summarize-traces.py'); m=importlib.util.module_from_spec(s); s.loader.exec_module(m)
with tempfile.NamedTemporaryFile(suffix='.zip') as f:
 with zipfile.ZipFile(f.name,'w') as z:
  z.writestr('0-trace.network',json.dumps({'type':'resource-snapshot','snapshot':{'request':{'url':'https://example.test/api/auth/login?secret=hidden','method':'POST','postData':'password'},'response':{'status':200,'headers':{'cookie':'token'}},'time':22}})+'\\n')
  z.writestr('0-trace.trace',json.dumps({'type':'frame-snapshot','snapshot':{'url':'https://example.test/admin/postavke','html':'Nemate dozvolu za ovu stranicu private email'}})+'\\n')
 print(json.dumps(m.summarize(f.name)))
`;
  const output = execFileSync('python3', ['-c', code], { encoding: 'utf8' });
  assert.match(output, /api\/auth\/login/);
  assert.match(output, /Nemate dozvolu za ovu stranicu/);
  assert.doesNotMatch(output, /password|token|cookie|hidden|private email/);
});
