import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderRuns } from './text-report.mjs';
test('prints coordinates, actual changed pixel counts, and missing runs', () => {
  const text = renderRuns([[{page:'layout',width:375,viteVsVite:0.1,height:{vite:600},repeatDifference:{bounds:{minX:1,minY:2,maxX:3,maxY:4},strips:[{fromY:0,toYExclusive:100,exactPixels:10}]}}],null,null]);
  for (const value of ['0.10000%', '(1,2)–(3,4)', '0–100: 10', 'No results (capture failed)']) assert.ok(text.includes(value));
});

test('partial capture failures remain explicit in text', () => {
  const text = renderRuns([[{page:'club',width:375,error:'context closed'}]]);
  assert.match(text, /club.*375.*capture failed: context closed/);
});
