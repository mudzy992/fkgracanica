import fs from 'node:fs';
import path from 'node:path';
const [before, after] = process.argv.slice(2);
if (!before || !after) throw new Error('Usage: compare-installed.mjs BEFORE_ARTIFACT AFTER_ARTIFACT');
let failure = false;
const summaries = [];
const annotate = text => summaries.push(text);
for (const mode of ['backend-ci', 'backend-prod', 'mobile-eas-prod', 'mobile-eas-dev']) {
  const files = [before, after].map(d => path.join(d, `${mode}.json`));
  if (files.some(f => !fs.existsSync(f))) { annotate(`${mode}: MISSING inventory; FAIL`); failure=true; continue; }
  const [a,b] = files.map(f => JSON.parse(fs.readFileSync(f)));
  const sets = [a,b].map(rows => new Set(rows.map(p => `${p.name}@${p.version}`)));
  const removed = [...sets[0]].filter(x => !sets[1].has(x)).sort(), added = [...sets[1]].filter(x => !sets[0].has(x)).sort();
  const pathMap = rows => new Map(rows.map(p => [p.path, `${p.name}@${p.version}`]));
  const [oldPaths,newPaths]=[a,b].map(pathMap);
  const pathChanges=[...new Set([...oldPaths.keys(),...newPaths.keys()])].filter(k=>oldPaths.get(k)!==newPaths.get(k));
  annotate(`${mode}: ${sets[0].size} -> ${sets[1].size} unique name@version; removed=${removed.length} added=${added.length}; changed physical paths=${pathChanges.length}`);
  if (mode === 'backend-prod') for (const name of ['magicast', 'source-map-js', '@babel/parser', '@babel/types', '@babel/helper-string-parser', '@babel/helper-validator-identifier']) annotate(`${mode} ${name}: ${a.filter(x => x.name === name).map(x => x.version).join(',') || 'absent'} -> ${b.filter(x => x.name === name).map(x => x.version).join(',') || 'absent'}`);
  if (mode === 'mobile-eas-prod') annotate(`mobile prod removed: ${removed.join(', ') || 'none'}; added: ${added.join(', ') || 'none'}`);
  for (const x of removed) console.log(`  - ${x}`);
  for (const x of added) console.log(`  + ${x}`);
  if (removed.length || added.length) failure = true; // No unproven use exceptions are accepted.
}
for(const run of ['backend-ci-install','backend-prune','mobile-eas-prod-install','mobile-eas-dev-install','mobile-test','mobile-coverage']) {
  const files=[before,after].map(d=>path.join(d,`${run}.status`));
  if(files.some(f=>!fs.existsSync(f))) {annotate(`${run}: MISSING status; FAIL`);failure=true;continue;}
  const codes=files.map(f=>fs.readFileSync(f,'utf8').trim());
  annotate(`${run}: ${codes[0]} -> ${codes[1]}`);
  if(codes[0] !== '0' || codes[1] !== '0') failure=true;
}
console.log(`::warning title=Lockfile equivalence::${summaries.join(' | ').replaceAll('%', '%25').replaceAll('\n', '%0A').replaceAll('\r', '%0D')}`);
process.exitCode=failure?1:0;
