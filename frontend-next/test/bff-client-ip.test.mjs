import assert from 'node:assert/strict';
import test from 'node:test';
import { applyClientIpHeaders, extractClientIp } from '../lib/bff-client-ip.ts';

test('extractClientIp picks rightmost IP from X-Forwarded-For and strips spoofed left values', () => {
  const headers = new Headers({ 'x-forwarded-for': '9.9.9.9, 203.0.113.42' });
  assert.equal(extractClientIp(headers), '203.0.113.42');
});

test('extractClientIp handles IPv4:port, IPv6 brackets, and X-Real-IP fallback', () => {
  assert.equal(extractClientIp(new Headers({ 'x-forwarded-for': '203.0.113.9:54321' })), '203.0.113.9');
  assert.equal(extractClientIp(new Headers({ 'x-forwarded-for': '[2001:db8::1]:443' })), '2001:db8::1');
  assert.equal(extractClientIp(new Headers({ 'x-real-ip': '198.51.100.5' })), '198.51.100.5');
});

test('extractClientIp ignores malformed or injection attempts', () => {
  const headers = new Headers({ 'x-forwarded-for': 'invalid-host, 198.51.100.8, bad\tvalue' });
  assert.equal(extractClientIp(headers), '198.51.100.8');
  assert.equal(extractClientIp(new Headers({ 'x-forwarded-for': 'not-an-ip' })), undefined);
});

test('applyClientIpHeaders sets both x-forwarded-for and x-real-ip when present', () => {
  const target = new Headers();
  applyClientIpHeaders(target, new Headers({ 'x-forwarded-for': '1.1.1.1, 203.0.113.10' }));
  assert.equal(target.get('x-forwarded-for'), '203.0.113.10');
  assert.equal(target.get('x-real-ip'), '203.0.113.10');
});
