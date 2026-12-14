// Response bodies may contain personal data even on public endpoints. Keep only
// a fixed vocabulary of schema keys and JSON structure; never log scalar values
// (including numbers), arbitrary keys, malformed JSON, HTML or plain text.
const SAFE_KEYS = new Set(['id', 'name', 'slug', 'title', 'content', 'data', 'items', 'club', 'stadium', 'squad', 'formation', 'slots', 'seasonStats', 'season', 'standing', 'totals', 'players', 'participations', 'photos', 'sections', 'def', 'mid', 'fwd', 'status', 'message']);
export function safePublicBodyPreview(body: string): string {
  if (!body.trim()) return '[empty]';
  try {
    const value: unknown = JSON.parse(body);
    function shape(input: unknown, depth: number): unknown {
      if (depth > 6) return '[depth-limit]';
      if (Array.isArray(input)) return input.slice(0, 5).map(item => shape(item, depth + 1));
      if (input && typeof input === 'object') {
        const result: Record<string, unknown> = {};
        for (const [key, entry] of Object.entries(input)) if (SAFE_KEYS.has(key)) result[key] = shape(entry, depth + 1);
        return result;
      }
      return input === null ? null : '[redacted]';
    }
    return JSON.stringify(shape(value, 0)).slice(0, 200);
  } catch { return '[unparseable body redacted]'; }
}
