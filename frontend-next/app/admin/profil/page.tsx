'use client';

import Link from 'next/link';
import { useAuth } from '../../../lib/auth';
import { resolveAdminRoleProfile } from '../../../lib/rbac';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { buttonVariants } from '../../../components/ui/button-variants';

export default function ProfilPage() {
  const { user } = useAuth();
  const profile = resolveAdminRoleProfile(user?.permissions ?? []);
  const displayName =
    `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim() || user?.email || '—';

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Moj profil</h1>
        <p className="mt-1 text-sm text-text-muted">
          Aktivna uloga: {profile}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Podaci korisnika</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <span className="text-text-muted">Ime i prezime: </span>
            <span className="font-medium text-text">{displayName}</span>
          </p>
          <p>
            <span className="text-text-muted">Email: </span>
            <span className="font-medium text-text">{user?.email ?? '—'}</span>
          </p>
          <div className="flex flex-wrap gap-2 pt-3">
            <Link href="/moj-racun" className={buttonVariants({ size: 'sm', variant: 'outline' })}>
              Članski portal (/moj-racun)
            </Link>
            <Link href="/clanstvo" className={buttonVariants({ size: 'sm', variant: 'outline' })}>
              Članstvo
            </Link>
            <Link href="/ulaznice" className={buttonVariants({ size: 'sm', variant: 'outline' })}>
              Ulaznice
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
