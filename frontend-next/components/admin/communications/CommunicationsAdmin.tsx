'use client';

import { useEffect, useState } from 'react';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { useAuth } from '../../../lib/auth';
import { hasPermission } from '../../../lib/permissions';
import { ContactTab } from './ContactTab';
import { CampaignsTab, SubscribersTab } from './NewsletterTabs';
import type { NewsletterTab, Tab } from './communications-shared';

export function CommunicationsAdmin() {
  const { user } = useAuth();
  const canContact = hasPermission(user?.permissions, 'contact.read');
  const canNewsletter = hasPermission(user?.permissions, 'newsletter.read');
  const canManageNewsletter = hasPermission(user?.permissions, 'newsletter.manage');
  const canReadSettings = hasPermission(user?.permissions, 'settings.read');
  const [tab, setTab] = useState<Tab>(canContact ? 'contact' : 'newsletter');
  const [newsletterTab, setNewsletterTab] = useState<NewsletterTab>('subscribers');
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('tab');
    if (requested === 'newsletter' && canNewsletter) setTab('newsletter');
    else if (requested === 'contact' && canContact) setTab('contact');
  }, [canContact, canNewsletter]);
  if (!canContact && !canNewsletter)
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">
          Potrebna je dozvola contact.read ili newsletter.read.
        </p>
      </Card>
    );
  const active: Tab =
    tab === 'contact' && !canContact
      ? 'newsletter'
      : tab === 'newsletter' && !canNewsletter
        ? 'contact'
        : tab;
  return (
    <main className="mx-auto max-w-7xl space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold">Komunikacije</h1>
        <p className="mt-1 text-sm text-text-muted">
          Kontakt poruke i email pretplatnici/kampanje.
        </p>
      </header>
      <Card className="flex flex-wrap gap-2 p-3" role="tablist" aria-label="Komunikacije">
        {canContact ? (
          <Button
            role="tab"
            aria-selected={active === 'contact'}
            size="sm"
            variant={active === 'contact' ? 'default' : 'outline'}
            onClick={() => setTab('contact')}
          >
            Kontakt poruke
          </Button>
        ) : null}
        {canNewsletter ? (
          <Button
            role="tab"
            aria-selected={active === 'newsletter'}
            size="sm"
            variant={active === 'newsletter' ? 'default' : 'outline'}
            onClick={() => setTab('newsletter')}
          >
            Newsletter
          </Button>
        ) : null}
      </Card>
      {active === 'contact' ? (
        <ContactTab />
      ) : (
        <div className="space-y-4">
          <Card className="flex gap-2 p-3" role="tablist" aria-label="Newsletter">
            {
              <Button
                role="tab"
                aria-selected={newsletterTab === 'subscribers'}
                size="sm"
                variant={newsletterTab === 'subscribers' ? 'default' : 'outline'}
                onClick={() => setNewsletterTab('subscribers')}
              >
                Pretplatnici
              </Button>
            }
            <Button
              role="tab"
              aria-selected={newsletterTab === 'campaigns'}
              size="sm"
              variant={newsletterTab === 'campaigns' ? 'default' : 'outline'}
              onClick={() => setNewsletterTab('campaigns')}
            >
              Kampanje
            </Button>
          </Card>
          {newsletterTab === 'subscribers' ? (
            <SubscribersTab canManage={canManageNewsletter} />
          ) : (
            <CampaignsTab canManage={canManageNewsletter} canReadSettings={canReadSettings} />
          )}
        </div>
      )}
    </main>
  );
}
