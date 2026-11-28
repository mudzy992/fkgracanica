import assert from 'node:assert/strict';
import test from 'node:test';
import { roleLanding } from '../lib/role-home.ts';

test('dashboard permission lands on administrator KPI dashboard', () => {
  assert.equal(roleLanding(['dashboard.read']), '/admin');
});

test('moderator and writer land on their actionable content queues', () => {
  assert.equal(roleLanding(['news.approve', 'gallery.approve']), '/admin/vijesti');
  assert.equal(roleLanding(['news.manage', 'news.submit']), '/admin/vijesti');
  assert.equal(roleLanding(['gallery.manage']), '/admin/galerija');
});

test('live staff and admission staff land on operational desks', () => {
  assert.equal(roleLanding(['live.manage', 'matches.manage']), '/admin/live');
  assert.equal(roleLanding(['admissions.scan']), '/admin/scan');
});

test('single-module roles get the first permitted dashboard area', () => {
  assert.equal(roleLanding(['finance.read']), '/admin/finance');
  assert.equal(roleLanding(['analytics.read']), '/admin/analitika');
  assert.equal(roleLanding(['audit.read']), '/admin/audit');
  assert.equal(roleLanding(['shop.manage']), '/admin/shop');
});

test('member or authenticated user without staff capabilities gets profile', () => {
  assert.equal(roleLanding([]), '/admin/profil');
  assert.equal(roleLanding(['membership.read']), '/admin/profil');
});
