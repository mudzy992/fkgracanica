import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
test('production Next Dockerfile uses standalone, non-root, health endpoint and public-only build args', () => {
  const dockerfile = read('frontend-next/Dockerfile');
  assert.match(dockerfile, /output|\.next\/standalone/);
  assert.match(dockerfile, /USER node/);
  assert.match(dockerfile, /HEALTHCHECK[\s\S]*\/api\/health/);
  const args = [...dockerfile.matchAll(/^ARG\s+(\w+)/gm)].map((m) => m[1]);
  assert.ok(args.length > 0);
  assert.ok(args.every((name) => name.startsWith('NEXT_PUBLIC_')));
  assert.doesNotMatch(dockerfile, /^\s*(?:ARG|ENV)\s+(?:DATABASE_URL|JWT|SECRET|PASSWORD|TOKEN)/m);
  assert.match(read('.dockerignore'), /\*\*\/\.env\.\*/);
  assert.match(read('.dockerignore'), /\*\*\/\.next/);
  assert.match(read('docker-compose.e2e.yml'), /dockerfile: frontend-next\/Dockerfile\s/);
  assert.match(read('scripts/e2e/up.sh'), /Production Next image built: size_bytes=/);
  const workflow = read('.github/workflows/next-e2e.yml');
  assert.match(workflow, /docker history --no-trunc=false/);
  assert.match(workflow, /docker image inspect --format '\{\{\.Size\}\}'/);
  assert.doesNotMatch(workflow, /docker (?:image )?push/);
});

test('targeted five-repeat diagnostics cannot turn a full run into a repeated run', () => {
  const workflow = read('.github/workflows/next-e2e.yml');
  assert.match(workflow, /repeat_five requires selected specs/);
  assert.match(workflow, /--repeat-each=5 --retries=0 --workers=1/);
});
