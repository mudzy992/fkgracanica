import test from 'node:test';
import assert from 'node:assert/strict';
import { validateCompose } from './validate-compose-routing.mjs';
const make = () => ({
  services:{frontend:{networks:{default:null},build:{args:{NEXT_PUBLIC_SOCKET_IO_PATH:'/backend/socket.io'}}},backend:{networks:{default:null,web:null,db_net:null,redis_net:null},labels:{
    'traefik.enable':'true','traefik.docker.network':'web',
    'traefik.http.routers.fkgracanica-api.rule':'Host(`fkgracanica.ba101.top`) && PathPrefix(`/backend`)',
    'traefik.http.routers.fkgracanica-api.entrypoints':'websecure','traefik.http.routers.fkgracanica-api.tls':'true',
    'traefik.http.routers.fkgracanica-api.tls.certresolver':'le','traefik.http.routers.fkgracanica-api.priority':'100',
    'traefik.http.routers.fkgracanica-api.middlewares':'fkgracanica-backend-strip',
    'traefik.http.middlewares.fkgracanica-backend-strip.stripprefix.prefixes':'/backend',
    'traefik.http.services.fkgracanica-api.loadbalancer.server.port':'3000',
  }},migrator:{},worker:{}}, networks:{default:{},web:{external:true},db_net:{external:true},redis_net:{external:true}},
});
test('valid backend proxy route passes',()=>assert.doesNotThrow(()=>validateCompose(make())));
test('missing PathPrefix fails even if the rest is valid',()=>{ const c=make();c.services.backend.labels['traefik.http.routers.fkgracanica-api.rule']='Host(`fkgracanica.ba101.top`)';assert.throws(()=>validateCompose(c),/PathPrefix/); });
test('missing strip, router priority or external network fails',()=>{for (const mutate of [c=>delete c.services.backend.labels['traefik.http.middlewares.fkgracanica-backend-strip.stripprefix.prefixes'],c=>c.services.backend.labels['traefik.http.routers.fkgracanica-api.priority']='0',c=>delete c.services.backend.networks.web]) {const c=make();mutate(c);assert.throws(()=>validateCompose(c));}});
