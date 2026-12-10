import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// These trees have independent layouts, or are explicitly outside Vite PublicLayout.
const outsideShell = /^(?:app\/(?:admin|live|prijava|platforma)\/|app\/global-error\.tsx$|components\/admin\/|components\/public\/(?:PublicShell|ShowcaseGate)\.tsx$)/;
function files(dir) {
  return readdirSync(resolve(root, dir), { withFileTypes: true }).flatMap(entry => {
    const path = `${dir}/${entry.name}`;
    return entry.isDirectory() ? files(path) : /\.tsx$/.test(path) ? [path] : [];
  });
}
test('public shell descendants cannot introduce a main landmark', () => {
  const violations = [...files('app'), ...files('components')].filter(path => !outsideShell.test(path))
    .filter(path => /<main(?:\s|>)/.test(readFileSync(resolve(root, path), 'utf8')));
  assert.deepEqual(violations, [], `Unexpected <main> in:\n${violations.join('\n')}`);
});
