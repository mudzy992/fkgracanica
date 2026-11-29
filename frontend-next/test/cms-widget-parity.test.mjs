import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const legacySchemas = await readFile(new URL('../../frontend/src/cms/widgets/schemas.ts', import.meta.url), 'utf8');
const nextRenderer = await readFile(new URL('../components/public/CmsPageSections.tsx', import.meta.url), 'utf8');

const schemaBlock = legacySchemas.match(/export const widgetSchemas = \{([\s\S]*?)\n\} as const/);
assert.ok(schemaBlock, 'legacy widget registry schema must remain discoverable');
const legacyTypes = [...schemaBlock[1].matchAll(/^\s*(?:'([^']+)'|([\w-]+)):\s*z\.object\(/gm)]
  .map((match) => match[1] ?? match[2]);

test('every legacy CMS widget type has an explicit Next rendering policy', () => {
  assert.ok(legacyTypes.length > 0);
  for (const type of legacyTypes) {
    assert.ok(nextRenderer.includes(`'${type}'`) || nextRenderer.includes(`\`${type}\``), `Next renderer is missing ${type}`);
  }
});

test('CMS-rendered HTML goes through the allow-list parser and debug config is not exposed', () => {
  assert.match(nextRenderer, /<SafeCmsHtml html=/);
  assert.doesNotMatch(nextRenderer, /JSON\.stringify\(config/);
  assert.match(nextRenderer, /Unsupported widget types are intentionally omitted/);
});
