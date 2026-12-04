import { expect, test } from '@playwright/test';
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

    await toolbar.getByRole('button', { name: 'Podnaslov H2' }).click();
    // Tiptap restores editor focus asynchronously after a toolbar command.
    // Do not send the next key to the still-focused toolbar button.
    await expect(editorSurface).toBeFocused();
    // Trace only this isolated synthetic editor's input events and H2 text.
    await editorSurface.evaluate((surface) => {
      const events: { type: string; data: string | null; text: string }[] = [];
      (surface as HTMLElement & { __e2eEvents?: typeof events }).__e2eEvents = events;
      for (const type of ['beforeinput', 'input']) surface.addEventListener(type, (event) => {
        events.push({ type, data: (event as InputEvent).data, text: surface.textContent ?? '' });
      });
    });
    await page.keyboard.type('Izvještaj sa utakmice');
    await page.keyboard.press('Enter');

    await toolbar.getByRole('button', { name: 'Podebljano' }).click();
    await expect(editorSurface).toBeFocused();
    await page.keyboard.type('Pobjeda FK Gračanica');
    await toolbar.getByRole('button', { name: 'Podebljano' }).click();
    await page.keyboard.type(' u derbiju kola.');
    console.log(`E2E_EDITOR_INPUT_TRACE ${JSON.stringify(await editorSurface.evaluate((surface) => (surface as HTMLElement & { __e2eEvents?: unknown }).__e2eEvents))}`);

    // Check the editor before save as well as after reload: this distinguishes
    // lost input/editor state from backend persistence or sanitizer changes.
    await expect(editorSurface.locator('h2')).toHaveText('Izvještaj sa utakmice');
    await expect(editorSurface.locator('strong')).toContainText('Pobjeda FK Gračanica');

    // Save draft
    await page.getByRole('button', { name: 'Kreiraj nacrt' }).click();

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
