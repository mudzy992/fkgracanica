'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthProvider, useAuth } from '../../lib/auth';
import { resolvePostLoginDestination } from '../../lib/member-portal-model';
import { sanitizeNextPath } from '../../lib/security';
import { Card, CardContent, CardHeader, CardDescription } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { PublicText } from '../../components/public/PublicText';
import { usePublicLanguage } from '../../components/public/PublicLanguageProvider';

function PrijavaInner({ initialNext }: { initialNext: string }) {
  const { language } = usePublicLanguage();
  const { login } = useAuth();
  const router = useRouter();
  const safeNext = sanitizeNextPath(initialNext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const signedInUser = await login(email, password);
      const destination = resolvePostLoginDestination(signedInUser.permissions, safeNext);
      router.push(destination);
    } catch (error) {
      setErr(
        error instanceof Error
          ? error.message
          : language === 'en'
            ? 'Something went wrong.'
            : 'Došlo je do greške.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-background grid place-items-center p-4" data-safe-next={safeNext}>
      <Card className="w-full max-w-md glass-premium">
        <CardHeader>
          <h1 className="font-display text-h1 font-bold leading-none tracking-tight"><PublicText bs="Prijava" en="Sign in" /></h1>
          <CardDescription><PublicText bs="FK Gračanica — prijava na račun" en="FK Gračanica — sign in to your account" /></CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="text-sm text-text-muted"><PublicText bs="Email" en="Email" /></label>
              <input
                id="login-email"
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2.5 text-sm text-text outline-none focus:ring-2 focus:ring-accent"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="login-password" className="text-sm text-text-muted"><PublicText bs="Lozinka" en="Password" /></label>
              <input
                id="login-password"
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

export function PrijavaClient({ initialNext }: { initialNext: string }) {
  return (
    <AuthProvider>
      <PrijavaInner initialNext={initialNext} />
    </AuthProvider>
  );
}
