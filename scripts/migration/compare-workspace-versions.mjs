// Compare all resolved package-name/version pairs from two `npm ls --all --json -w <workspace>` snapshots.
import { readFileSync } from 'node:fs';
const [before, after] = process.argv.slice(2);
if (!before || !after) throw new Error('Usage: node compare-workspace-versions.mjs before.json after.json');
function collect(file) {
  const found = new Map();
  function visit(deps) {
    for (const [name, entry] of Object.entries(deps || {})) {
      if (entry.version) {
        if (!found.has(name)) found.set(name, new Set());
        found.get(name).add(entry.version);
      }
      visit(entry.dependencies);
    }
  }
  visit(JSON.parse(readFileSync(file, 'utf8')).dependencies);
  return found;
}
const a = collect(before), b = collect(after);
let differences = 0;
for (const name of [...new Set([...a.keys(), ...b.keys()])].sort()) {
  const oldVersions = [...(a.get(name) || [])].sort().join(', ');
  const newVersions = [...(b.get(name) || [])].sort().join(', ');
  if (oldVersions !== newVersions) {
    console.log(`${name}: [${oldVersions}] -> [${newVersions}]`);
    differences++;
  }
}
console.log(`${differences} package(s) with changed resolved version sets`);
process.exitCode = differences ? 1 : 0;
