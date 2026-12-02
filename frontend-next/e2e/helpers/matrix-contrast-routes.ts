import { readFileSync } from 'node:fs';
import path from 'node:path';

// Derive the route inventory from matrix 03 rather than maintaining a second
// hand-written list. Each distinct target is audited once per theme.
export function matrixContrastRoutes(matrixPath = path.resolve(process.cwd(), '../docs/migration/03-ROUTE-PARITY-MATRIX.md')): string[] {
  const matrix = readFileSync(matrixPath, 'utf8');
  const sections = matrix.slice(matrix.indexOf('## 2. Javne rute'), matrix.indexOf('## 4.'));
  const publicUrls = matrix.slice(matrix.indexOf('### 5.1'), matrix.indexOf('### 5.2'));
  const paths = new Set<string>();
  for (const line of `${sections}\n${publicUrls}`.split('\n')) {
    if (!line.startsWith('| `')) continue;
    const cell = line.split('|')[2] ?? '';
    for (const match of cell.matchAll(/`(\/[^`]*)`/g)) paths.add(match[1]);
  }
  paths.add('/moj-racun');
  return [...paths].sort();
}
