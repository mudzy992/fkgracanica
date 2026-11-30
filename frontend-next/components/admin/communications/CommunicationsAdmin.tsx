'use client';

import { useEffect, useState } from 'react';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { useAuth } from '../../../lib/auth';
import { hasPermission } from '../../../lib/permissions';
import { visibleCommunicationsTabs } from '../../../lib/communications-admin-model';
import { ContactTab } from './ContactTab';
import { EmailLogPanel } from './EmailLogPanel';
import { CampaignsTab, SubscribersTab } from './NewsletterTabs';
import type { NewsletterTab, Tab } from './communications-shared';

export function CommunicationsAdmin() {
  const { user } = useAuth();
  const permissions = user?.permissions ?? [];
  const tabs = visibleCommunicationsTabs(permissions);
  const canContact = hasPermission(permissions, 'contact.read');
  const canNewsletter = hasPermission(permissions, 'newsletter.read');
  const canManageNewsletter = hasPermission(permissions, 'newsletter.manage');
  const canReadSettings = hasPermission(permissions, 'settings.read');
  const [tab, setTab] = useState<Tab>(tabs[0] ?? 'contact');
  const [newsletterTab, setNewsletterTab] = useState<NewsletterTab>('subscribers');

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('tab');
    if (requested === 'newsletter' && canNewsletter) setTab('newsletter');
    else if (requested === 'contact' && canContact) setTab('contact');
    else if (requested === 'email-log' && canReadSettings) setTab('email-log');
  }, [canContact, canNewsletter, canReadSettings]);

  if (!tabs.length) {
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">
          Vaša uloga nema pravo pregleda komunikacija.
        </p>
      </Card>
    );
  }

  const active: Tab = tabs.includes(tab) ? tab : tabs[0];

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold">Komunikacije</h1>
        <p className="mt-1 text-sm text-text-muted">
          Kontakt poruke, pretplatnici i newsletter kampanje.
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
        {canReadSettings ? (
          <Button
            role="tab"
            aria-selected={active === 'email-log'}
            size="sm"
            variant={active === 'email-log' ? 'default' : 'outline'}
            onClick={() => setTab('email-log')}
          >
            Neuspjeli emailovi
          </Button>
        ) : null}
      </Card>

      {active === 'contact' ? (
        <ContactTab />
      ) : active === 'email-log' && canReadSettings ? (
        <EmailLogPanel />
      ) : (
        <div className="space-y-4">
          <Card className="flex flex-wrap gap-2 p-3" role="tablist" aria-label="Newsletter">
            <Button
              role="tab"
              aria-selected={newsletterTab === 'subscribers'}
              size="sm"
              variant={newsletterTab === 'subscribers' ? 'default' : 'outline'}
              onClick={() => setNewsletterTab('subscribers')}
            >
              Pretplatnici
            </Button>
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
    </div>
  );
}
