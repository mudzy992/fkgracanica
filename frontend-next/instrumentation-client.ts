// Next.js client instrumentation runs before the app hydrates. Keep this
// separate from React layouts so registration is available on every route.
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // PWA is progressive enhancement; network pages must work without it.
    });
  }, { once: true });
}
