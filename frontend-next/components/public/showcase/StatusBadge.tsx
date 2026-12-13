import type { ShowcaseBadge } from '@/lib/showcase';
const labels: Record<ShowcaseBadge, string> = { ready: 'Spremno', in_progress: 'U toku', after_launch: 'Poslije lansiranja', web_only: 'Web admin' };
const variants: Record<ShowcaseBadge, string> = { ready: 'bg-success/10 text-success', in_progress: 'bg-amber-500/15 text-amber-700 dark:text-amber-300', after_launch: 'bg-surface text-text-muted', web_only: 'bg-primary/10 text-primary' };
export function StatusBadge({ badge, percent }: { badge: ShowcaseBadge; percent?: number }) { return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${variants[badge]}`}>{labels[badge]}{badge === 'in_progress' && percent != null ? ` · ${percent}%` : ''}</span>; }
