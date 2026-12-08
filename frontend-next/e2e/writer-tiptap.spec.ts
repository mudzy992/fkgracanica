import { expect, test } from './helpers/observed-test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { attachConsoleErrorGuard, loginAs } from './helpers/e2e-env';

test.describe('Writer Tiptap WYSIWYG round-trip & HTML sanitization', () => {
  test('Writer creates rich-text news draft with Tiptap toolbar and verifies reload round-trip [route:/admin/vijesti/novo] [route:/admin/vijesti/[id]/uredi]', async ({
    page,
  }) => {
    const guard = attachConsoleErrorGuard(page);
    await loginAs(page, 'writer');

    await page.goto('/admin/vijesti/novo');

    // Verify dynamically loaded Tiptap toolbar mounts on writer route
    const toolbar = page.getByRole('toolbar', { name: 'Alati za formatiranje vijesti' });
    await expect(toolbar).toBeVisible({ timeout: 15_000 });

    const articleTitle = `E2E Tiptap Vijest ${Date.now()}`;
    await page.getByPlaceholder('Naslov vijesti').fill(articleTitle);
    await page.getByPlaceholder('Sažetak za karticu vijesti…').fill('E2E sažetak za Tiptap round-trip provjeru.');

    // Type formatted content in ProseMirror editable surface
    const editorSurface = page.locator('.ProseMirror[contenteditable="true"]').first();
    await expect(editorSurface).toBeVisible();
    await editorSurface.click();

    // Immediate typing after the toolbar click: no focus wait or instrumentation.
    await toolbar.getByRole('button', { name: 'Podnaslov H2' }).click();
    await page.keyboard.type('Izvještaj sa utakmice');
    await page.keyboard.press('Enter');

    await toolbar.getByRole('button', { name: 'Podebljano' }).click();
    await page.keyboard.type('Pobjeda FK Gračanica');
    await toolbar.getByRole('button', { name: 'Podebljano' }).click();
    await page.keyboard.type(' u derbiju kola.');

    // Check the editor before save as well as after reload: this distinguishes
    // lost input/editor state from backend persistence or sanitizer changes.
    await expect(editorSurface.locator('h2')).toHaveText('Izvještaj sa utakmice');
    await expect(editorSurface.locator('strong')).toContainText('Pobjeda FK Gračanica');

    // Save draft
    const saveResponse = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/backend/news' && response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Kreiraj nacrt' }).click();
    const response = await saveResponse;
    expect(response.ok()).toBeTruthy();
    const saved = await response.json();
    expect(saved.content).toContain('<h2>Izvještaj sa utakmice</h2>');
    // The production image build intentionally excludes mobile sources; the
    // Playwright runner imports the real mobile parser from the checkout.
    const mobileModulePath = pathToFileURL(resolve(process.cwd(), '../mobile/src/lib/html-text.ts')).href;
    const { htmlToParagraphs } = await import(mobileModulePath);
    expect(htmlToParagraphs(saved.content).join('\n')).toContain('Izvještaj sa utakmice');

    // Redirects or stays on edit route with persisted ID
    await page.waitForURL(/\/admin\/vijesti\/[^/]+\/uredi|\/admin\/vijesti\/?$/, {
      timeout: 15_000,
    });

    if (page.url().endsWith('/uredi')) {
      // Reload edit route and assert Tiptap round-trip preserved H2 + strong markup
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('toolbar', { name: 'Alati za formatiranje vijesti' })).toBeVisible({
        timeout: 15_000,
      });
      await expect(page.getByPlaceholder('Naslov vijesti')).toHaveValue(articleTitle);
      const reloadedEditor = page.locator('.ProseMirror[contenteditable="true"]').first();
      await expect(reloadedEditor.locator('h2')).toContainText('Izvještaj sa utakmice');
      await expect(reloadedEditor.locator('strong')).toContainText('Pobjeda FK Gračanica');
    } else {
      await expect(page.getByText(articleTitle)).toBeVisible({ timeout: 12_000 });
    }

    guard.assertClean();
  });
});
