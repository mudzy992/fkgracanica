// Compare lockfile-resolved dependency closures without relying on npm ls.
// Usage: node scripts/migration/compare-workspace-versions.mjs BEFORE AFTER
import { readFileSync } from 'node:fs';
import path from 'node:path';

const [oldFile, newFile] = process.argv.slice(2);
if (!oldFile || !newFile) throw new Error('Usage: compare-workspace-versions.mjs BEFORE AFTER');
const read = file => JSON.parse(readFileSync(file, 'utf8')).packages;
const before = read(oldFile), after = read(newFile);

function closure(packages, workspace, kind) {
  const result = new Map(), seen = new Set(), missing = new Set();
  const root = packages[workspace];
  if (!root) throw new Error(`Missing workspace ${workspace}`);
  const initial = kind === 'production'
    ? { ...root.dependencies, ...root.optionalDependencies }
    : { ...root.devDependencies };
  function resolve(from, name) {
    let dir = from;
    while (true) {
      const key = (dir ? `${dir}/` : '') + `node_modules/${name}`;
      if (packages[key]) return key;
      if (!dir) return null;
      dir = path.posix.dirname(dir);
      if (dir === '.') dir = '';
    }
  }
  function visit(from, name, required = true) {
    let location = resolve(from, name);
    if (!location) { if (required) missing.add(`${from} -> ${name}`); return; }
    let item = packages[location];
    if (item.link) {
      location = item.resolved;
      item = packages[location];
      if (!item) throw new Error(`Broken workspace link: ${location}`);
    }
    if (item.version) {
      if (!result.has(name)) result.set(name, new Set());
      result.get(name).add(item.version);
    }
    if (seen.has(location)) return;
    seen.add(location);
    for (const name of Object.keys(item.dependencies || {})) visit(location, name);
    for (const name of Object.keys(item.optionalDependencies || {})) visit(location, name, false);
    // Peers may be absent under --legacy-peer-deps; include any actually resolved.
    for (const name of Object.keys(item.peerDependencies || {})) visit(location, name, false);
  }
  for (const name of Object.keys(initial)) visit(workspace, name, kind !== 'production' || !(name in (root.optionalDependencies || {})));
  return { result, missing };
}
let changes = 0;
for (const workspace of ['backend', 'mobile']) for (const kind of ['production', 'dev']) {
  const a = closure(before, workspace, kind), b = closure(after, workspace, kind);
  let count = 0;
  for (const name of [...new Set([...a.result.keys(), ...b.result.keys()])].sort()) {
    const x = [...(a.result.get(name) || [])].sort().join(', '), y = [...(b.result.get(name) || [])].sort().join(', ');
    if (x !== y) { console.log(`${workspace} ${kind} ${name}: [${x}] -> [${y}]`); count++; }
  }
  for (const name of [...new Set([...a.missing, ...b.missing])].sort()) {
    if (a.missing.has(name) !== b.missing.has(name)) { console.log(`${workspace} ${kind} unresolved ${name}: ${a.missing.has(name)} -> ${b.missing.has(name)}`); count++; }
  }
  console.log(`${workspace} ${kind}: ${count} differences (${a.result.size} -> ${b.result.size} package names; required unresolved ${a.missing.size} -> ${b.missing.size})`);
  changes += count;
}
process.exitCode = changes ? 1 : 0;
