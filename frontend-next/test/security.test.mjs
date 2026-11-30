import assert from 'node:assert/strict';
import test from 'node:test';
import { sanitizeNextPath, toSafeVideoEmbedUrl } from '../lib/security.ts';
import { getPublicEnv, getServerEnv } from '../lib/env.ts';
import { isSameOriginMutation } from '../lib/auth-cookies.ts';

test('sanitizeNextPath preserves valid internal paths and blocks open redirects', () => {
  assert.equal(sanitizeNextPath('/admin/vijesti?tab=draft#top'), '/admin/vijesti?tab=draft#top');
  assert.equal(sanitizeNextPath('/moj-racun'), '/moj-racun');
  assert.equal(sanitizeNextPath('//evil.tld/phish'), '/admin');
  assert.equal(sanitizeNextPath('https://evil.tld/phish'), '/admin');
  assert.equal(sanitizeNextPath('/\\evil.tld'), '/admin');
  assert.equal(sanitizeNextPath('javascript:alert(1)'), '/admin');
  assert.equal(sanitizeNextPath('/prijava'), '/admin');
  assert.equal(sanitizeNextPath('/admin/login'), '/admin');
  assert.equal(sanitizeNextPath('/admin\r\nSet-Cookie: a=1'), '/admin');
  assert.equal(sanitizeNextPath(undefined), '/admin');
});

test('toSafeVideoEmbedUrl allows only HTTPS YouTube/Vimeo and normalizes embed URLs', () => {
  assert.equal(
    toSafeVideoEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=12'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
  );
  assert.equal(
    toSafeVideoEmbedUrl('https://youtu.be/dQw4w9WgXcQ'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
  );
  assert.equal(
    toSafeVideoEmbedUrl('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
  );
  assert.equal(
    toSafeVideoEmbedUrl('https://vimeo.com/123456789'),
    'https://player.vimeo.com/video/123456789',
  );
  assert.equal(toSafeVideoEmbedUrl('javascript:alert(1)'), null);
  assert.equal(toSafeVideoEmbedUrl('http://www.youtube.com/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(toSafeVideoEmbedUrl('https://evil.example/embed/dQw4w9WgXcQ'), null);
  assert.equal(toSafeVideoEmbedUrl('https://www.youtube.com/watch?v=bad'), null);
});

test('isSameOriginMutation validates Origin, Referer fallback, and Sec-Fetch-Site', () => {
  const sameOriginReq = new Request('https://fkgracanica.ba/api/backend/news', {
    method: 'POST',
    headers: { host: 'fkgracanica.ba', origin: 'https://fkgracanica.ba' },
  });
  assert.equal(isSameOriginMutation(sameOriginReq), true);

  const crossOriginReq = new Request('https://fkgracanica.ba/api/backend/news', {
    method: 'POST',
    headers: { host: 'fkgracanica.ba', origin: 'https://evil.example' },
  });
  assert.equal(isSameOriginMutation(crossOriginReq), false);

  const crossRefererNoOrigin = new Request('https://fkgracanica.ba/api/backend/news', {
    method: 'POST',
    headers: { host: 'fkgracanica.ba', referer: 'https://evil.example/csrf' },
  });
  assert.equal(isSameOriginMutation(crossRefererNoOrigin), false);

  const sameRefererNoOrigin = new Request('https://fkgracanica.ba/api/backend/news', {
    method: 'POST',
    headers: { host: 'fkgracanica.ba', referer: 'https://fkgracanica.ba/admin/vijesti' },
  });
  assert.equal(isSameOriginMutation(sameRefererNoOrigin), true);

  const crossSiteFetch = new Request('https://fkgracanica.ba/api/backend/news', {
    method: 'POST',
    headers: { host: 'fkgracanica.ba', 'sec-fetch-site': 'cross-site' },
  });
  assert.equal(isSameOriginMutation(crossSiteFetch), false);
});

test('getServerEnv and getPublicEnv normalize valid URLs and reject malformed ones', () => {
  const srv = getServerEnv({ INTERNAL_API_URL: 'http://backend:3000/', NEXT_PUBLIC_SITE_URL: 'https://fk.ba/' });
  assert.equal(srv.apiBaseUrl, 'http://backend:3000/api/v1');
  assert.equal(srv.siteUrl, 'https://fk.ba');

  const pub = getPublicEnv({ NEXT_PUBLIC_SITE_URL: 'https://fk.ba/', NEXT_PUBLIC_REALTIME_URL: 'https://api.fk.ba/' });
  assert.equal(pub.siteUrl, 'https://fk.ba');
  assert.equal(pub.realtimeUrl, 'https://api.fk.ba');

  assert.throws(() => getServerEnv({ INTERNAL_API_URL: 'ftp://bad.host' }), /Unsupported protocol/);
  assert.throws(() => getServerEnv({ INTERNAL_API_URL: 'not a url' }), /Invalid URL/);
});
