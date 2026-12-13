'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthProvider, useAuth } from '../../lib/auth';
import { resolvePostLoginDestination } from '../../lib/member-portal-model';
import { sanitizeNextPath } from '../../lib/security';
import { PublicText } from '../../components/public/PublicText';
import { usePublicLanguage } from '../../components/public/PublicLanguageProvider';

const inputClass = 'flex h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-background px-3 py-2 text-[16px] text-text placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';
function PrijavaInner({ initialNext }: { initialNext: string }) {
  const { language } = usePublicLanguage();
  const { login, user, isLoading } = useAuth();
  const router = useRouter();
  const safeNext = sanitizeNextPath(initialNext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!isLoading && user) router.replace(resolvePostLoginDestination(user.permissions, sanitizeNextPath(safeNext)));
  }, [isLoading, user, router, safeNext]);
  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (password.length < 6 || submitting) return;
    setError(false); setSubmitting(true);
    try {
      const signedInUser = await login(email, password);
      router.replace(resolvePostLoginDestination(signedInUser.permissions, sanitizeNextPath(safeNext)));
    } catch { setError(true); } finally { setSubmitting(false); }
  }
  const isEnglish = language === 'en';
  return <main className="flex min-h-dvh items-center justify-center bg-surface p-4" data-safe-next={safeNext}>
    {isLoading ? <div className="mx-auto mt-24 h-64 w-full max-w-md animate-pulse rounded-xl bg-surface" /> : !user && <div className="w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-background shadow-sm"><div className="p-8"><h1 className="mb-2 text-2xl font-bold text-primary-light"><PublicText bs="Prijava" en="Sign in" /></h1><p className="mb-6 text-sm text-text-muted"><PublicText bs="Za članove, ulaznice i osoblje kluba — jedna prijava za sve." en="One login for members, tickets, and club staff." /></p><form onSubmit={onSubmit} className="space-y-4"><label className="sr-only" htmlFor="login-email"><PublicText bs="Email" en="Email" /></label><input id="login-email" type="email" autoComplete="email" placeholder="Email" className={inputClass} value={email} onChange={event => setEmail(event.target.value)} required /><label className="sr-only" htmlFor="login-password"><PublicText bs="Lozinka" en="Password" /></label><input id="login-password" type="password" autoComplete="current-password" placeholder={isEnglish ? 'Password' : 'Lozinka'} className={inputClass} value={password} onChange={event => setPassword(event.target.value)} minLength={6} required />{error && <p role="alert" className="text-sm text-danger"><PublicText bs="Neispravni podaci za prijavu" en="Invalid login credentials" /></p>}<button type="submit" className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-[15px] font-bold leading-none text-white transition-colors hover:bg-primary-light hover:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 sm:h-10 sm:px-5 sm:text-base lg:h-11 lg:px-6 xl:h-10 xl:px-5 xl:text-[15px]" disabled={submitting}><PublicText bs="Prijavi se" en="Sign in" /></button></form><p className="mt-6 text-center text-sm text-text-muted"><Link href="/" className="text-primary-light hover:underline"><PublicText bs="Nazad" en="Back" /></Link></p></div></div>}
  </main>;
}
export function PrijavaClient({ initialNext }: { initialNext: string }) { return <AuthProvider><PrijavaInner initialNext={initialNext} /></AuthProvider>; }
