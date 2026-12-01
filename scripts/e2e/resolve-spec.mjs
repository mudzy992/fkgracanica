#!/usr/bin/env node
// Convert a comma-separated allowlist of existing spec filenames to Playwright
// filename regexes. No shell interpolation, options, traversal, or globs.
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

export function resolveSpecs(input, directory) {
  if (!input.trim()) return [];
  const names = input.split(',').map((item) => item.trim());
  if (names.length > 20 || names.some((name) => !/^[a-zA-Z0-9][a-zA-Z0-9_-]*\.spec\.ts$/.test(name))) {
    throw new Error('Invalid spec: use comma-separated existing *.spec.ts basenames only.');
  }
  if (new Set(names).size !== names.length || names.some((name) => !existsSync(path.join(directory, name)))) {
    throw new Error('Unknown or duplicate E2E spec.');
  }
  return names.map((name) => `e2e/${name.replaceAll('.', '[.]')}$`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const directory = fileURLToPath(new URL('../../frontend-next/e2e/', import.meta.url));
    console.log(resolveSpecs(process.env.E2E_SPEC ?? '', directory).join('\n'));
  } catch {
    console.error('Invalid E2E spec selection.');
    process.exitCode = 1;
  }
}
