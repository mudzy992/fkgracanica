import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('..', import.meta.url));
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory()
    ? files(join(dir, entry.name))
    : /\.[jt]sx$/.test(entry.name) ? [join(dir, entry.name)] : []);
}
function violations(text, name) {
  const source = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  // React directives must occur in the directive prologue, not in comments or arbitrary strings.
  for (const statement of source.statements) {
    if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression)) break;
    if (statement.expression.text === 'use client') return [];
  }
  const hits = [];
  function visit(node) {
    if (ts.isJsxAttribute(node) && /^on[A-Z]\w*$/.test(node.name.getText(source)) && node.initializer) {
      hits.push(`${name}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1}: ${node.name.getText(source)}`);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return hits;
}
test('guard detects server JSX event props and respects the client directive', () => {
  assert.equal(violations('export default () => <Link onClick={() => {}} />', 'server.tsx').length, 1);
  assert.equal(violations('/* "use client" */\nexport default () => <button onClick={() => {}} />', 'server.tsx').length, 1);
  assert.equal(violations('"use client"; export default () => <Link onClick={() => {}} />', 'client.tsx').length, 0);
});
test('app and component files without a client directive do not pass event handlers', () => {
  const all = ['app', 'components'].flatMap((dir) => files(join(root, dir)));
  assert.deepEqual(all.flatMap((file) => violations(readFileSync(file, 'utf8'), relative(root, file))), []);
});
