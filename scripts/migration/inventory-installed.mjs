// Inventory physically installed packages, including nested node_modules, without following symlinks.
import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd(), rows = [];
const seen = new Set();
function modules(dir) {
  if (!fs.existsSync(dir) || seen.has(dir)) return;
  seen.add(dir);
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
    const base = path.join(dir, entry.name);
    if (entry.name.startsWith('@')) {
      for (const sub of fs.readdirSync(base, { withFileTypes: true })) if (sub.isDirectory()) packageDir(path.join(base, sub.name));
    } else packageDir(base);
  }
}
function packageDir(dir) {
  try {
    const p = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    if (p.name && p.version) rows.push({name:p.name, version:p.version, path:path.relative(root, dir)});
  } catch (e) { if (e.code !== 'ENOENT') throw e; }
  modules(path.join(dir, 'node_modules'));
}
modules(path.join(root, 'node_modules'));
for (const workspace of ['backend', 'mobile', 'frontend', 'frontend-next']) modules(path.join(root, workspace, 'node_modules'));
rows.sort((a,b) => a.path.localeCompare(b.path));
console.log(JSON.stringify(rows, null, 2));
