import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import {
  THEME_INIT_SCRIPT,
  THEME_INIT_SCRIPT_SHA256,
  THEME_STORAGE_KEY,
} from '../lib/theme.ts';
import {
  isPremiumFeaturePath,
  isPremiumModulesEnabled,
} from '../lib/feature-flags.ts';
import {
  ADMIN_NAV_GROUPS,
  isAdminNavItemVisible,
} from '../components/admin/admin-nav.ts';

const nextRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));

function runThemeInitScript({ storedTheme, prefersLight = false, storedLang }) {
  const classes = new Set(['dark']);
  const root = {
    lang: 'bs',
    dataset: { theme: 'dark' },
    style: { colorScheme: 'dark' },
    classList: {
      toggle(name, force) {
        if (force === undefined) {
          if (classes.has(name)) classes.delete(name);
          else classes.add(name);
        } else if (force) {
          classes.add(name);
        } else {
          classes.delete(name);
        }
      },
    },
  };
  const storage = new Map();
  if (storedTheme != null) storage.set(THEME_STORAGE_KEY, storedTheme);
  if (storedLang != null) storage.set('fk_lang', storedLang);

  const context = vm.createContext({
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
    },
    document: {
      documentElement: root,
      cookie: storedLang ? `fk_lang=${storedLang}` : '',
    },
    window: {
      matchMedia: (query) => ({
        matches: query.includes('light') ? prefersLight : !prefersLight,
      }),
    },
  });
  vm.runInContext(THEME_INIT_SCRIPT, context);
  return { classes, root };
}

test('Q2: THEME_INIT_SCRIPT_SHA256 matches exact SHA-256 digest of inline pre-hydration script', () => {
  const actual = `'sha256-${createHash('sha256').update(THEME_INIT_SCRIPT, 'utf8').digest('base64')}'`;
  assert.equal(THEME_INIT_SCRIPT_SHA256, actual);
});

test('Q2: pre-hydration script applies stored theme synchronously before first paint (zero flash)', () => {
  const light = runThemeInitScript({ storedTheme: 'light' });
  assert.equal(light.classes.has('light'), true);
  assert.equal(light.classes.has('dark'), false);
  assert.equal(light.root.dataset.theme, 'light');
  assert.equal(light.root.style.colorScheme, 'light');

  const dark = runThemeInitScript({ storedTheme: 'dark', prefersLight: true });
  assert.equal(dark.classes.has('dark'), true);
  assert.equal(dark.classes.has('light'), false);
  assert.equal(dark.root.dataset.theme, 'dark');

  const sysLight = runThemeInitScript({ storedTheme: null, prefersLight: true });
  assert.equal(sysLight.classes.has('light'), true);
  assert.equal(sysLight.root.dataset.theme, 'light');

  const fallbackDark = runThemeInitScript({ storedTheme: null, prefersLight: false });
  assert.equal(fallbackDark.classes.has('dark'), true);
  assert.equal(fallbackDark.root.dataset.theme, 'dark');

  const english = runThemeInitScript({ storedTheme: 'light', storedLang: 'en' });
  assert.equal(english.root.lang, 'en');
});

test('Q2: root layout does not read cookies() so static/ISR routes remain eligible', () => {
  const layoutSource = readFileSync(resolve(nextRoot, 'app/layout.tsx'), 'utf8');
  assert.doesNotMatch(layoutSource, /getRequestPublicLanguage|next\/headers|\bcookies\s*\(/);
  assert.match(layoutSource, /THEME_INIT_SCRIPT/);
  assert.match(layoutSource, /suppressHydrationWarning/);
});

test('Q1: premium/shop/loyalty routes are feature-flagged off by default and /admin/loyalty is retained behind flag', () => {
  assert.equal(isPremiumModulesEnabled({}), false);
  assert.equal(isPremiumModulesEnabled({ FEATURE_PREMIUM_MODULES: 'false' }), false);
  assert.equal(isPremiumModulesEnabled({ FEATURE_PREMIUM_MODULES: 'true' }), true);
  assert.equal(isPremiumModulesEnabled({ NEXT_PUBLIC_FEATURE_PREMIUM_MODULES: '1' }), true);

  assert.equal(isPremiumFeaturePath('/premium'), true);
  assert.equal(isPremiumFeaturePath('/premium/shop'), true);
  assert.equal(isPremiumFeaturePath('/premium/loyalty'), true);
  assert.equal(isPremiumFeaturePath('/admin/shop'), true);
  assert.equal(isPremiumFeaturePath('/admin/loyalty'), true);
  assert.equal(isPremiumFeaturePath('/vijesti'), false);
  assert.equal(isPremiumFeaturePath('/admin/vijesti'), false);

  const allItems = ADMIN_NAV_GROUPS.flatMap((group) => group.items);
  const shopItem = allItems.find((item) => item.to === '/admin/shop');
  const loyaltyItem = allItems.find((item) => item.to === '/admin/loyalty');
  assert.ok(shopItem, '/admin/shop must exist in ADMIN_NAV_GROUPS');
  assert.ok(loyaltyItem, '/admin/loyalty must NOT be deleted (keep behind feature flag until F8)');
  assert.equal(shopItem.featureFlag, 'premium');
  assert.equal(loyaltyItem.featureFlag, 'premium');

  assert.equal(isAdminNavItemVisible(shopItem, { premiumEnabled: false }), false);
  assert.equal(isAdminNavItemVisible(loyaltyItem, { premiumEnabled: false }), false);
  assert.equal(isAdminNavItemVisible(shopItem, { premiumEnabled: true }), true);
  assert.equal(isAdminNavItemVisible(loyaltyItem, { premiumEnabled: true }), false);
});
