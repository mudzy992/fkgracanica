import fs from 'node:fs';

export function renderRuns(runs) {
  const lines = ['# Vite vs Vite: determinism', '', '| State | Viewport | Run | Exact difference | Document height | Bounding box (x,y) | Different pixels per 100px strip |', '|---|---:|---:|---:|---:|---|---|'];
  for (let i = 0; i < runs.length; i++) {
    if (!runs[i]?.length) { lines.push(`| No results (capture failed) | — | ${i + 1} | — | — | — | — |`); continue; }
    for (const row of runs[i]) {
      if (row.error) { lines.push(`| ${row.page} | ${row.width} | ${i + 1} | capture failed: ${row.error.replaceAll('|','/').replaceAll('\n',' ')} | — | — | — |`); continue; }
      const b = row.repeatDifference?.bounds;
      const bounds = b ? `(${b.minX},${b.minY})–(${b.maxX},${b.maxY})` : 'none';
      const strips = (row.repeatDifference?.strips ?? []).map(s => `${s.fromY}–${s.toYExclusive}: ${s.exactPixels ?? 'unavailable'}`).join('; ');
      lines.push(`| ${row.page} | ${row.width} | ${i + 1} | ${row.viteVsVite.toFixed(5)}% | ${row.height.vite} | ${bounds} | ${strips || 'none'} |`);
    }
  }
  return lines.join('\n') + '\n';
}
if (process.argv[1]?.endsWith('text-report.mjs')) {
  const runs = [1,2,3].map(i => {
    const file = `visual-artifacts/run-${i}/results.json`;
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  });
  const result = renderRuns(runs);
  console.log(result);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, result);
}
