export type MonriFormPayload = { action: string; fields: Record<string, string> };

const ALLOWED_MONRI_ACTIONS = new Set([
  'https://ipg.monri.com/v2/form',
  'https://ipgtest.monri.com/v2/form',
]);

export function parseMonriForm(value: unknown): MonriFormPayload | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as { action?: unknown; fields?: unknown };
  if (typeof candidate.action !== 'string' || !ALLOWED_MONRI_ACTIONS.has(candidate.action)) return null;
  if (!candidate.fields || typeof candidate.fields !== 'object' || Array.isArray(candidate.fields)) return null;

  const entries = Object.entries(candidate.fields as Record<string, unknown>);
  if (entries.length === 0 || entries.length > 40) return null;
  const fields: Record<string, string> = {};
  for (const [key, fieldValue] of entries) {
    if (!/^[A-Za-z0-9_.-]{1,100}$/.test(key) || typeof fieldValue !== 'string' || fieldValue.length > 10_000) {
      return null;
    }
    fields[key] = fieldValue;
  }
  return { action: candidate.action, fields };
}
