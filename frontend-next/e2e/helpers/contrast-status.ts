export type UnscannedReason = 'missing-fixture' | 'session-setup' | 'http-404' | 'http-error' | 'redirect' | 'theme-mismatch' | 'timeout-or-test-error';

export function navigationFailure(status: number | undefined, expectedPath: string, actualPath: string): UnscannedReason | null {
  if (actualPath !== expectedPath) return 'redirect';
  if (status === 404) return 'http-404';
  if (status === undefined || status >= 400) return 'http-error';
  return null;
}
