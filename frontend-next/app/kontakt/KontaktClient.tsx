'use client';

import { useState } from 'react';
import { getApiUrl } from '../../lib/media';
import { PublicText } from '../../components/public/PublicText';
import { usePublicLanguage } from '../../components/public/PublicLanguageProvider';

export default function KontaktClient() {
  const { language } = usePublicLanguage();
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`${getApiUrl()}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error(language === 'en' ? 'Message could not be sent.' : 'Slanje nije uspjelo.');
      setSent(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : (language === 'en' ? 'An error occurred.' : 'Došlo je do greške.'));
    } finally {
      setPending(false);
    }
  };

  if (sent) {
    return (
      <div className="glass-premium rounded-2xl border border-border bg-surface p-8 text-center">
        <p className="font-display text-h2 font-bold"><PublicText bs="Hvala!" en="Thank you!" /></p>
        <p className="mt-2 text-text-muted"><PublicText bs="Poruka je poslana. Odgovorit ćemo uskoro." en="Your message has been sent. We will reply soon." /></p>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div className="rounded-2xl border border-border bg-surface p-6">
        <h3 className="font-display font-bold">FK Gračanica</h3>
        <p className="mt-2 text-sm text-text-muted"><PublicText bs="Stadion Luke, Gračanica" en="Luke Stadium, Gračanica" /></p>
        <p className="text-sm text-text-muted">kontakt@fkgracanica.ba</p>
      </div>
      <form onSubmit={onSubmit} className="glass-premium space-y-4 rounded-2xl border border-border bg-surface p-6">
        <input
          placeholder={language === 'en' ? 'Name' : 'Ime'}
          aria-label={language === 'en' ? 'Name' : 'Ime'}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="w-full rounded-lg border border-border bg-surface-deep px-4 py-3 text-sm"
          required
        />
        <input
          type="email"
          placeholder="Email"
          aria-label="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="w-full rounded-lg border border-border bg-surface-deep px-4 py-3 text-sm"
          required
        />
        <textarea
          placeholder={language === 'en' ? 'Message' : 'Poruka'}
          aria-label={language === 'en' ? 'Message' : 'Poruka'}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          className="min-h-[120px] w-full rounded-lg border border-border bg-surface-deep px-4 py-3 text-sm"
          required
        />
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-primary py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          {pending
            ? (language === 'en' ? 'Sending...' : 'Šaljem...')
            : (language === 'en' ? 'Send message' : 'Pošalji poruku')}
        </button>
      </form>
    </div>
  );
}
