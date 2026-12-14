import fs from 'node:fs';
import path from 'node:path';
const ids = (process.argv[2] ?? '').split(',').filter(Boolean);
const base = 'visual-artifacts';
const rows = [];
for (const name of fs.readdirSync(base).filter(x => /^group-\d+$/.test(x)).sort((a,b) => Number(a.slice(6)) - Number(b.slice(6)))) {
  const file = path.join(base, name, 'results.json');
  if (fs.existsSync(file)) rows.push(...JSON.parse(fs.readFileSync(file, 'utf8')));
}
for (const page of ids) for (const width of [375, 768, 1280]) {
  if (page === 'layout-menu' && width === 1280) continue;
  if (!rows.some(r => r.page === page && r.width === width)) rows.push({page, width, error:'No result: group timed out or setup failed'});
}
fs.writeFileSync(path.join(base, 'results.json'), JSON.stringify(rows, null, 2));
const table = ['| Stranica | Širina | Pixelmatch | Visina Next−Vite | Landmarkovi bez para |', '|---|---:|---:|---:|---:|'];
for (const row of rows) table.push(row.error
  ? `| ${row.page} | ${row.width} | capture failed: ${row.error.replaceAll('|','/').replaceAll('\n',' ')} | — | — |`
  : `| ${row.page} | ${row.width} | ${row.pixelmatchPercent.toFixed(3)}%${row.clipped ? ' (isječak 20000px)' : ''} | ${row.height.next - row.height.vite} | ${row.missingLandmarks} |`);
const text = table.join('\n') + '\n';
fs.writeFileSync(path.join(base, 'results.md'), text);
console.log(text);
