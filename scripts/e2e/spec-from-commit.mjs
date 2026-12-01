#!/usr/bin/env node
// A migration-branch push fallback when GitHub cannot dispatch a workflow
// absent from the default branch. A validated trailer selects specific specs.
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { resolveSpecs } from './resolve-spec.mjs';

export function specFromCommit(message, directory) {
  const lines = message.split(/\r?\n/).filter((line) => line.startsWith('E2E-SPEC:'));
  if (!lines.length) return '';
  if (lines.length !== 1) throw new Error('Duplicate E2E spec trailers');
  const input = lines[0].slice('E2E-SPEC:'.length).trim();
  if (!input) throw new Error('Empty E2E spec trailer');
  resolveSpecs(input, directory);
  return input.split(',').map((item) => item.trim()).join(',');
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const dir = fileURLToPath(new URL('../../frontend-next/e2e/', import.meta.url));
    console.log(specFromCommit(process.env.E2E_COMMIT_MESSAGE ?? '', dir));
  } catch {
    console.error('Invalid E2E-SPEC commit trailer.');
    process.exitCode = 1;
  }
}
