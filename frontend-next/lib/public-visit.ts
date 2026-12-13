export function recordPublicVisit() {
  // Never send analytics while a token-bearing unsubscribe URL is active.
  if (window.location?.pathname === '/newsletter/unsubscribe') return;
  try {
    if (window.sessionStorage.getItem('fk_visit_sent') === '1') return;
  } catch { /* Storage may be disabled; still attempt the anonymous request. */ }

  let visitorId: string;
  try {
    visitorId = window.localStorage.getItem('fk_visitor_id') || '';
    if (!visitorId) {
      const bytes = new Uint8Array(16);
      window.crypto.getRandomValues(bytes);
      visitorId = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
      window.localStorage.setItem('fk_visitor_id', visitorId);
    }
  } catch {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    visitorId = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }
  try {
    window.sessionStorage.setItem('fk_visit_sent', '1');
  } catch { /* The stable visitor id still deduplicates on the analytics backend. */ }
  void fetch('/api/backend/public-analytics/visit', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ platform: 'web', visitorId }),
    keepalive: true,
  }).catch(() => undefined);
}

