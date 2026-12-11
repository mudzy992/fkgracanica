const IP_PATTERN = /^[0-9a-fA-F:.]{2,45}$/;

function normalizeIpCandidate(raw: string): string | undefined {
  let value = raw.trim();
  if (!value) return undefined;
  if (value.startsWith('[') && value.includes(']')) {
    value = value.slice(1, value.indexOf(']'));
  } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(value)) {
    value = value.slice(0, value.lastIndexOf(':'));
  }
  return IP_PATTERN.test(value) ? value : undefined;
}

/**
 * Extracts the real client IP appended by the edge reverse proxy (Coolify, 1 hop).
 * Takes the rightmost valid entry from X-Forwarded-For to neutralize client-spoofed
 * left entries, falling back to X-Real-IP.
 */
export function extractClientIp(headers: Pick<Headers, 'get'>): string | undefined {
  const xff = headers.get('x-forwarded-for');
  if (xff) {
    const parts = xff.split(',');
    for (let i = parts.length - 1; i >= 0; i -= 1) {
      const candidate = normalizeIpCandidate(parts[i] ?? '');
      if (candidate) return candidate;
    }
  }
  const realIp = headers.get('x-real-ip');
  return realIp ? normalizeIpCandidate(realIp) : undefined;
}

/**
 * Forwards the single verified client IP to the internal NestJS backend, which runs
 * with `trust proxy = 1` over the private Docker network (1 hop from Next BFF).
 */
export function applyClientIpHeaders(target: Headers, source: Pick<Headers, 'get'>): void {
  const ip = extractClientIp(source);
  if (!ip) return;
  target.set('x-forwarded-for', ip);
  target.set('x-real-ip', ip);
}

/** Only call from an already dynamic server route, never an ISR/static route. */
export async function getDynamicClientIpHeaders(): Promise<Headers> {
  const { headers } = await import('next/headers');
  const target = new Headers();
  applyClientIpHeaders(target, await headers());
  return target;
}
