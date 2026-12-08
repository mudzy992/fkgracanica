/** Vite ShowcaseGate: preview overrides loading; only literal 'true' enables mode. */
export function showcaseGateState(loading: boolean, flag: string | undefined, preview: string | null): 'loading' | 'showcase' | 'content' {
  if (preview === '1') return 'showcase';
  if (loading) return 'loading';
  return flag === 'true' ? 'showcase' : 'content';
}
