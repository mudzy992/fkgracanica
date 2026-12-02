// React emits unminified diagnostics in development and numeric errors in
// production. Keep both hydration mismatch and client-render fallback errors.
export function isHydrationDiagnostic(message: string): boolean {
  return /hydration|react error #(?:418|423)\b|minified react error #(?:418|423)\b/i.test(message);
}
