'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { formatSarajevoDate } from '../../lib/public-date';
import { Button } from '../ui/button';
import { NewsSectionTitle } from './NewsSectionTitle';

type Comment = { id: string; userId: string; content: string; createdAt: string; user?: { firstName?: string | null; lastName?: string | null; email: string } | null };

export function NewsCommentsSection({ newsId }: { newsId: string }) {
  const { user, isAuthenticated } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [content, setContent] = useState('');
  const [error, setError] = useState(false);
  const load = useCallback(async (signal?: AbortSignal) => {
    const response = await fetch(`/api/backend/news/${encodeURIComponent(newsId)}/comments`, { cache: 'no-store', signal });
    if (!response.ok) throw new Error('Comments request failed');
    let value: unknown = await response.json();
    while (value && typeof value === 'object' && !Array.isArray(value)) {
      const obj = value as Record<string, unknown>;
      const next = obj.data ?? obj.items ?? obj.results;
      if (next === undefined || next === value) throw new Error('Invalid comments response');
      value = next;
    }
    if (!Array.isArray(value)) throw new Error('Invalid comments response');
    setComments(value as Comment[]);
  }, [newsId]);
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).catch(() => { if (!controller.signal.aborted) setError(true); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [load]);
  async function mutate(method: 'POST' | 'DELETE', id?: string) {
    setPending(true); setError(false);
    try {
      const path = id ? `/api/backend/news/comments/${encodeURIComponent(id)}` : `/api/backend/news/${encodeURIComponent(newsId)}/comments`;
      const response = await fetch(path, { method, credentials: 'same-origin', ...(method === 'POST' ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: content.trim() }) } : {}) });
      if (!response.ok) throw new Error('Comment action failed');
      if (method === 'POST') setContent('');
      await load();
    } catch { setError(true); } finally { setPending(false); }
  }
  return <section className="mt-14">
    <NewsSectionTitle><span className="inline-flex items-center gap-2"><MessageCircle size={16} />Komentari ({comments.length})</span></NewsSectionTitle>
    {error && <p role="alert" className="text-sm text-text-muted">Podatke nije moguće učitati. Provjerite vezu i pokušajte ponovo.</p>}
    {loading ? <p className="text-sm text-text-muted">Učitavanje…</p> : <div className="space-y-3">{comments.map((comment) => <div key={comment.id} className="glass-premium rounded-xl p-4 sm:p-5"><div className="flex items-start justify-between gap-2"><div><p className="text-sm font-semibold text-white/90">{comment.user ? [comment.user.firstName, comment.user.lastName].filter(Boolean).join(' ') || comment.user.email : 'Korisnik'}</p><p className="text-xs text-text-muted">{formatSarajevoDate(comment.createdAt)}</p></div>{(user?.permissions.includes('news.manage') || comment.userId === user?.id) && <Button size="sm" variant="ghost" disabled={pending} onClick={() => { if (window.confirm('Obrisati komentar?')) void mutate('DELETE', comment.id); }}>Obriši</Button>}</div><p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-white/75">{comment.content}</p></div>)}{!comments.length && !error && <p className="text-center text-sm text-text-muted">Još nema komentara. Budite prvi!</p>}</div>}
    {isAuthenticated ? <div className="glass-premium mt-6 space-y-3 rounded-xl p-4 sm:p-5"><textarea value={content} onChange={(event) => setContent(event.target.value)} placeholder="Napišite komentar…" rows={3} className="flex w-full rounded-md border border-white/10 bg-background/50 px-3 py-2 text-sm" /><Button onClick={() => void mutate('POST')} disabled={!content.trim() || pending}>Objavi</Button></div> : <p className="mt-6 text-center text-sm text-text-muted"><Link href="/prijava" className="font-medium text-primary-light hover:text-white">Prijavite se</Link> kao član da biste komentirali.</p>}
  </section>;
}
