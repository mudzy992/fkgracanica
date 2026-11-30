'use client';

import { useState } from 'react';
import { usePublicLanguage } from '@/components/public/PublicLanguageProvider';

export function NewsletterInlineForm() {
  const { language } = usePublicLanguage();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setStatus('submitting');
    setMessage(null);
    try {
      const res = await fetch('/api/backend/newsletter/subscribe', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(
          body.message ||
            (language === 'en' ? 'Unable to subscribe right now.' : 'Prijava trenutno nije uspjela.'),
        );
      }
      setStatus('done');
      setEmail('');
      setMessage(
        language === 'en'
          ? 'Thank you for subscribing to club updates.'
          : 'Hvala na prijavi na klupske novosti.',
      );
    } catch (err) {
      setStatus('error');
      setMessage(
        err instanceof Error
          ? err.message
          : language === 'en'
            ? 'Unable to subscribe right now.'
            : 'Prijava trenutno nije uspjela.',
      );
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
      <label htmlFor="cms-newsletter-email" className="sr-only">
        {language === 'en' ? 'Email address' : 'Email adresa'}
      </label>
      <input
        id="cms-newsletter-email"
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={language === 'en' ? 'your@email.com' : 'vas@email.ba'}
        className="min-h-11 w-full rounded-xl border border-border bg-background px-4 py-2 text-sm text-text placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-light sm:max-w-xs"
      />
      <button
        type="submit"
        disabled={status === 'submitting'}
        className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-light disabled:opacity-60"
      >
        {status === 'submitting'
          ? language === 'en'
            ? 'Sending…'
            : 'Slanje…'
          : language === 'en'
            ? 'Subscribe'
            : 'Prijavi se'}
      </button>
      {message ? (
        <p
          role="status"
          aria-live="polite"
          className={`text-xs ${status === 'error' ? 'text-rose-400' : 'text-emerald-400'}`}
        >
          {message}
        </p>
      ) : null}
    </form>
  );
}
