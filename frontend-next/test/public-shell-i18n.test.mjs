import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHELL_I18N } from '../lib/public-shell-i18n.ts';

// Keys used by Vite PublicLayout, footer, nav, auth, language switcher and Sheet.
const required = ['nav.home','nav.club','nav.news','nav.gallery','nav.team','nav.league','nav.sponsors','nav.trophies','nav.contact','nav.search','nav.login','nav.myAccount','nav.openMenu','actions.close','actions.language','actions.logout','footer.menu','footer.quickLinks','footer.contact','footer.dashboard','footer.appCta','footer.appVersion'];
test('every Vite shell translation exists in both languages', () => {
  for (const language of ['bs', 'en']) {
    assert.deepEqual(Object.keys(SHELL_I18N[language]).sort(), [...required].sort());
    for (const key of required) assert.ok(typeof SHELL_I18N[language][key] === 'string' && SHELL_I18N[language][key].length, `${language}: ${key}`);
  }
});
