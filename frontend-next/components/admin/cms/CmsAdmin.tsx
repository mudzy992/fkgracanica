'use client';

import { useState } from 'react';
import { useAuth } from '../../../lib/auth';
import { hasPermission } from '../../../lib/permissions';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { MenuPanel } from './CmsMenuPanel';
import { PageBuilder } from './CmsPageBuilder';
import { PagesPanel } from './CmsPagesPanel';

export function CmsAdmin() {
  const { user } = useAuth();
  const canManage = hasPermission(user?.permissions, 'cms.manage');
  const [tab, setTab] = useState<'pages' | 'menu'>('pages');
  if (!canManage)
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">Potrebna je dozvola cms.manage.</p>
      </Card>
    );
  return (
    <main className="mx-auto max-w-7xl space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold">CMS</h1>
        <p className="mt-1 text-sm text-text-muted">Stranice, widgeti i glavna navigacija.</p>
      </header>
      <Card className="flex gap-2 p-3" role="tablist" aria-label="CMS">
        <Button
          role="tab"
          aria-selected={tab === 'pages'}
          size="sm"
          variant={tab === 'pages' ? 'default' : 'outline'}
          onClick={() => setTab('pages')}
        >
          Stranice
        </Button>
        <Button
          role="tab"
          aria-selected={tab === 'menu'}
          size="sm"
          variant={tab === 'menu' ? 'default' : 'outline'}
          onClick={() => setTab('menu')}
        >
          Meni
        </Button>
      </Card>
      {tab === 'pages' ? <PagesPanel /> : <MenuPanel />}
    </main>
  );
}
export function CmsPageAdmin({ id }: { id: string }) {
  const { user } = useAuth();
  if (!hasPermission(user?.permissions, 'cms.manage'))
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">Potrebna je dozvola cms.manage.</p>
      </Card>
    );
  return (
    <main className="mx-auto max-w-7xl">
      <PageBuilder id={id} />
    </main>
  );
}
