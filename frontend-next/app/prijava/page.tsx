'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AuthProvider, useAuth } from '../../lib/auth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { PublicText } from '../../components/public/PublicText';
import { usePublicLanguage } from '../../components/public/PublicLanguageProvider';

function PrijavaInner() {
  const { language } = usePublicLanguage();
  const { login } = useAuth();
  const router = useRouter();
  const [next, setNext] = useState('/admin');
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get('next');
    if (p) setNext(p);
  }, []);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      await login(email, password);
      router.push(next);
    } catch (e) {
      setErr(e instanceof Error ? e.message : language === 'en' ? 'Something went wrong.' : 'Došlo je do greške.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-background grid place-items-center p-4">
      <Card className="w-full max-w-md glass-premium">
        <CardHeader>
          <CardTitle className="font-display text-h1"><PublicText bs="Prijava" en="Sign in" /></CardTitle>
          <CardDescription><PublicText bs="FK Gračanica — prijava na račun" en="FK Gračanica — sign in to your account" /></CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="text-sm text-text-muted"><PublicText bs="Email" en="Email" /></label>
              <input
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2.5 text-sm text-text outline-none focus:ring-2 focus:ring-accent"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="text-sm text-text-muted"><PublicText bs="Lozinka" en="Password" /></label>
              <input
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2.5 text-sm text-text outline-none focus:ring-2 focus:ring-accent"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {err ? (
              <p role="alert" className="text-sm text-danger">
                {err}
              </p>
            ) : null}
            <Button type="submit" variant="premium" size="default" className="w-full" disabled={loading}>
              {loading ? <PublicText bs="Prijava…" en="Signing in…" /> : <PublicText bs="Prijavi se" en="Sign in" />}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}

export default function PrijavaPage() {
  return (
    <AuthProvider>
      <PrijavaInner />
    </AuthProvider>
  );
}
