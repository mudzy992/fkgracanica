import { test as base, expect } from '@playwright/test';

// Diagnostics contain paths, not query strings, headers, cookies or response bodies.
export const test = base.extend<{ observeFailures: void }>({
  observeFailures: [async ({ context }, use, testInfo) => {
    const responses: string[] = [];
    const consoleLines: string[] = [];
    const clean = (value: string) => value
      .replace(/(password|token|authorization|cookie|secret)(["'\s:=]+)[^\s,"'}]+/gi, '$1$2[redacted]')
      .slice(0, 500);
    const observe = (page: import('@playwright/test').Page) => {
      page.on('response', response => {
        const status = response.status();
        if (status >= 200 && status < 300) return;
        let path = '[invalid URL]';
        try { path = new URL(response.url()).pathname; } catch { /* no raw URL */ }
        responses.push(`${response.request().method()} ${path} ${status}`);
      });
      page.on('console', message => {
        consoleLines.push(`${message.type()}: ${clean(message.text())}`);
        if (consoleLines.length > 20) consoleLines.shift();
      });
    };
    context.pages().forEach(observe);
    context.on('page', observe);
    await use();
    context.off('page', observe);
    if (testInfo.status !== testInfo.expectedStatus) {
      let path = '';
      try { path = new URL(context.pages()[0]?.url() ?? '').pathname; } catch { /* about:blank */ }
      testInfo.annotations.push({ type: 'diagnostic-url', description: path || '(no URL)' });
      for (const response of responses) testInfo.annotations.push({ type: 'http-non-2xx', description: response });
      testInfo.annotations.push({ type: 'browser-console-last-20', description: consoleLines.join('\n') || '(none)' });
    }
  }, { auto: true }],
});
export { expect };
