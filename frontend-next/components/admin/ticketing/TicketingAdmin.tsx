'use client';

import { useState } from 'react';
import { useAuth } from '../../../lib/auth';
import { hasPermission } from '../../../lib/permissions';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { ConfigPanel } from './TicketingConfigPanel';
import { OrdersPanel } from './TicketingOrdersPanel';
import { SeasonPanel } from './TicketingSeasonPanel';
import { TABS, type Tab } from './ticketing-shared';

export function TicketingAdmin() {
  const { user } = useAuth();
  const canManage = hasPermission(user?.permissions, 'ticketing.manage');
  const [tab, setTab] = useState<Tab>('orders');
  if (!canManage)
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">Potrebna je dozvola ticketing.manage.</p>
      </Card>
    );
  return (
    <main className="mx-auto max-w-7xl space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold">Ulaznice i naplata</h1>
        <p className="mt-1 text-sm text-text-muted">
          Narudžbe, sezonske karte, prodaja i pružaoci plaćanja.
        </p>
      </header>
      <Card className="flex flex-wrap gap-2 p-3" role="tablist" aria-label="Upravljanje ulaznicama">
        {TABS.map((item) => (
          <Button
            key={item.key}
            role="tab"
            aria-selected={tab === item.key}
            size="sm"
            variant={tab === item.key ? 'default' : 'outline'}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </Button>
        ))}
      </Card>
      {tab === 'orders' ? (
        <OrdersPanel />
      ) : tab === 'season' ? (
        <SeasonPanel />
      ) : (
        <ConfigPanel key={tab} tab={tab} />
      )}
    </main>
  );
}
