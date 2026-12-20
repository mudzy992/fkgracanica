import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export function validateCompose(c) {
  const f = c.services?.frontend, b = c.services?.backend;
  if (!f || !b) throw new Error('frontend and backend are required');
  if (f.ports?.length) throw new Error('frontend publishes host ports');
  if (!('default' in (f.networks ?? {})) || !('default' in (b.networks ?? {}))) throw new Error('backend and frontend need default network');
  if (f.build?.args?.NEXT_PUBLIC_SOCKET_IO_PATH !== '/backend/socket.io') throw new Error('incorrect socket build path');
  if (Object.keys(c.services).sort().join(',') !== 'backend,frontend,migrator,worker' || Object.keys(c.networks ?? {}).sort().join(',') !== 'db_net,default,redis_net,web') throw new Error('unexpected service or network');
  if (!('web' in (b.networks ?? {})) || c.networks.web?.external !== true) throw new Error('backend must join external web network');
  const labels = b.labels ?? {};
  const rule = labels['traefik.http.routers.fkgracanica-api.rule'] ?? '';
  if (!/Host\(`[^`]+`\)\s*&&\s*PathPrefix\(`\/backend`\)/.test(rule)) throw new Error('backend must have Host and PathPrefix(`/backend`) router');
  const expected = {
    'traefik.enable':'true',
    'traefik.docker.network':'web',
    'traefik.http.routers.fkgracanica-api.entrypoints':'websecure',
    'traefik.http.routers.fkgracanica-api.tls':'true',
    'traefik.http.routers.fkgracanica-api.tls.certresolver':'le',
    'traefik.http.routers.fkgracanica-api.middlewares':'fkgracanica-backend-strip',
    'traefik.http.middlewares.fkgracanica-backend-strip.stripprefix.prefixes':'/backend',
    'traefik.http.services.fkgracanica-api.loadbalancer.server.port':'3000',
  };
  for (const [key,value] of Object.entries(expected)) if (labels[key] !== value) throw new Error(`backend label ${key} must be ${value}`);
  if (Number(labels['traefik.http.routers.fkgracanica-api.priority']) !== 100) throw new Error('backend router priority must be 100');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const c = JSON.parse(await readFile(process.argv[2], 'utf8'));
  validateCompose(c);
  // No env, mounts, or build arguments: only requested labels and networks.
  for (const name of ['backend','frontend']) {
    const s = c.services[name];
    const summary = JSON.stringify({service:name, labels:s.labels ?? {}, networks:Object.keys(s.networks ?? {}).sort()});
    console.log(summary);
    console.log(`::notice title=Compose ${name} labels and networks::${summary.replaceAll('%','%25')}`);
  }
  console.log('Compose routing checks PASS; external Coolify router priority and web network require runtime verification.');
}
