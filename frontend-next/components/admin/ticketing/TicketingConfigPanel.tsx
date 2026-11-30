'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { useAuth } from '../../../lib/auth';
import { hasPermission } from '../../../lib/permissions';
import {
  providerReady,
  validCategory,
  validTicketingSettings,
  type TicketCategory,
  type TicketingAdminConfig,
} from '../../../lib/ticketing-admin-model';
import { ImagePathField } from '../clubs/ClubHub';
import { Alert, api, errorMessage, Field } from './ticketing-shared';

export function ConfigPanel({ tab }: { tab: 'settings' | 'payments' }) {
  const { user } = useAuth();
  const canBrowse =
    hasPermission(user?.permissions, 'media.read') ||
    hasPermission(user?.permissions, 'media.manage');
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['ticketing', 'admin', 'config'],
    queryFn: () => api<TicketingAdminConfig>('/ticketing/admin/config'),
  });
  const save = useMutation({
    mutationFn: (settings: Record<string, string>) =>
      api<TicketingAdminConfig>('/ticketing/admin/config', {
        method: 'PATCH',
        body: JSON.stringify(settings),
      }),
    onSuccess: async (config) => {
      client.setQueryData(['ticketing', 'admin', 'config'], config);
      await client.invalidateQueries({ queryKey: ['settings'] });
    },
  });
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [success, setSuccess] = useState(false);
  useEffect(() => {
    if (query.data) {
      setSettings(query.data.settings);
      setCategories(query.data.categories);
    }
  }, [query.data]);
  const set = (key: string, value: string) => {
    setSettings((current) => ({ ...current, [key]: value }));
    setSuccess(false);
  };
  const saveSettings = () => {
    if (tab === 'settings') {
      const ok =
        validTicketingSettings({
          capacity: settings['ticketing.stadiumCapacity'] ?? '5000',
          discount: settings['ticketing.memberDiscountPercent'] ?? '10',
          maxPerUser: settings['ticketing.maxBoxOfficeTicketsPerUser'] ?? '4',
          seasonPrice: settings['ticketing.seasonPassPrice'] ?? '0',
          seasonLabel: settings['ticketing.seasonPassLabel'] ?? 'Sezonska karta',
          membershipPrice: settings['membership.annualPrice'] ?? '50',
        }) && categories.every(validCategory);
      if (!ok) {
        window.alert('Provjerite kapacitet, popust, cijene i kategorije.');
        return;
      }
      save.mutate({ ...settings, 'ticketing.categories': JSON.stringify(categories) });
    } else {
      const amount = Number(settings['membership.annualPrice']);
      if (!Number.isFinite(amount) || amount < 0) {
        window.alert('Cijena članstva ne može biti negativna.');
        return;
      }
      save.mutate(settings);
    }
  };
  if (query.isLoading)
    return (
      <p aria-busy="true" className="p-8 text-center text-text-muted">
        Učitavanje postavki…
      </p>
    );
  if (query.error)
    return (
      <div className="space-y-3">
        <Alert>{errorMessage(query.error, 'Postavke nisu učitane.')}</Alert>
        <Button size="sm" variant="outline" onClick={() => void query.refetch()}>
          Pokušaj ponovo
        </Button>
      </div>
    );
  if (!query.data) return null;
  const field = (
    key: string,
    label: string,
    type = 'text',
    props?: { min?: number; max?: number; step?: number },
  ) => (
    <Field
      key={key}
      label={label}
      type={type}
      value={settings[key] ?? ''}
      onChange={(value) => set(key, value)}
      {...props}
    />
  );
  const toggle = (key: string, label: string, disabled = false) => (
    <label key={key} className={`flex items-center gap-3 text-sm ${disabled ? 'opacity-60' : ''}`}>
      <input
        type="checkbox"
        checked={settings[key] === 'true'}
        disabled={disabled}
        onChange={(event) => set(key, String(event.target.checked))}
        className="h-4 w-4 accent-primary"
      />
      {label}
    </label>
  );
  return (
    <div className="space-y-5">
      {tab === 'settings' ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {field('ticketing.stadiumCapacity', 'Kapacitet stadiona', 'number', {
              min: 1,
              step: 1,
            })}
            {field('ticketing.memberDiscountPercent', 'Popust za članove (%)', 'number', {
              min: 0,
              max: 100,
              step: 0.1,
            })}
            {field(
              'ticketing.maxBoxOfficeTicketsPerUser',
              'Maksimalno ulaznica po korisniku',
              'number',
              { min: 1, step: 1 },
            )}
            {field('ticketing.seasonPassPrice', 'Cijena sezonske karte (KM)', 'number', {
              min: 0,
              step: 0.01,
            })}
            {field('ticketing.seasonPassLabel', 'Naziv sezonske karte')}
          </div>
          {toggle('ticketing.boxOfficeEnabled', 'Prodaja na blagajni')}
          <ImagePathField
            label="Pozadina kartice"
            value={settings['ticketing.ticketCardBackground'] ?? ''}
            onChange={(value) => set('ticketing.ticketCardBackground', value)}
            canBrowse={canBrowse}
          />
          <section className="space-y-3">
            <h2 className="font-semibold">Kategorije ulaznica</h2>
            {categories.map((category, index) => (
              <div
                key={category.id}
                className="grid gap-3 rounded-xl border border-[var(--border-subtle)] p-3 sm:grid-cols-[1fr_140px_auto_auto]"
              >
                <Field
                  label="Naziv"
                  value={category.label}
                  onChange={(value) =>
                    setCategories((items) =>
                      items.map((item, i) => (i === index ? { ...item, label: value } : item)),
                    )
                  }
                />
                <Field
                  label="Cijena (KM)"
                  type="number"
                  value={String(category.price)}
                  onChange={(value) =>
                    setCategories((items) =>
                      items.map((item, i) =>
                        i === index ? { ...item, price: Number(value) } : item,
                      ),
                    )
                  }
                  min={0}
                  step={0.01}
                />
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={category.isActive !== false}
                    onChange={(event) =>
                      setCategories((items) =>
                        items.map((item, i) =>
                          i === index ? { ...item, isActive: event.target.checked } : item,
                        ),
                      )
                    }
                  />
                  Aktivna
                </label>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setCategories((items) => items.filter((_, i) => i !== index))}
                >
                  Ukloni
                </Button>
              </div>
            ))}
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setCategories((items) => [
                  ...items,
                  { id: `cat-${Date.now()}`, label: 'Nova kategorija', price: 5, isActive: true },
                ])
              }
            >
              + Dodaj kategoriju
            </Button>
          </section>
        </>
      ) : (
        <>
          <Card className="p-4">
            <p className="text-sm font-medium">Status naplate</p>
            <p className="mt-1 text-sm">
              {query.data.onlineReady ? 'Spremno za online naplatu' : 'Online naplata nije spremna'}
            </p>
            <p className="mt-1 text-xs text-text-muted">
              Samo Stripe checkout je operativan; PayPal/Monri podaci se mogu pohraniti, ali njihova
              naplata nije aktivirana.
            </p>
          </Card>
          {toggle('ticketing.onlineEnabled', 'Online kupovina ulaznica', !query.data.onlineReady)}
          {toggle('membership.onlineEnabled', 'Online kupovina članstva', !query.data.onlineReady)}
          {field('membership.annualPrice', 'Godišnja cijena članstva (KM)', 'number', {
            min: 0,
            step: 0.01,
          })}
          <label className="block text-sm">
            Podrazumijevani pružalac
            <select
              value={settings['payments.defaultProvider'] || 'stripe'}
              onChange={(event) => set('payments.defaultProvider', event.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            >
              <option value="stripe">Stripe</option>
              <option value="paypal">PayPal</option>
              <option value="monri">Monri</option>
            </select>
          </label>
          {(['stripe', 'paypal', 'monri'] as const).map((provider) => (
            <Card key={provider} className="space-y-3 p-4">
              <header className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">{provider.toUpperCase()}</h2>
                <span
                  className={`rounded-full px-2 py-1 text-xs ${providerReady(query.data!.providerStatus[provider]) ? 'bg-emerald-500/15 text-emerald-500' : 'bg-surface-deep text-text-muted'}`}
                >
                  {providerReady(query.data!.providerStatus[provider])
                    ? 'Spremno'
                    : 'Nije konfigurisano'}
                </span>
              </header>
              {toggle(`payments.${provider}.enabled`, 'Omogućen')}
              <div className="grid gap-3 sm:grid-cols-2">
                {(provider === 'stripe'
                  ? ['publishableKey', 'secretKey', 'webhookSecret']
                  : provider === 'paypal'
                    ? ['clientId', 'clientSecret', 'mode', 'currency', 'webhookId']
                    : ['merchantKey', 'authenticationKey', 'mode']
                ).map((key) => {
                  const fullKey = `payments.${provider}.${key}`;
                  return (
                    <Field
                      key={fullKey}
                      label={fullKey
                        .replace(`payments.${provider}.`, '')
                        .replace(/[A-Z]/g, (char) => ` ${char.toLowerCase()}`)}
                      type={
                        /secret|authenticationKey/i.test(key)
                          ? 'password'
                          : key === 'mode'
                            ? 'text'
                            : 'text'
                      }
                      value={settings[fullKey] ?? ''}
                      onChange={(value) => set(fullKey, value)}
                      placeholder={/secret|authenticationKey/i.test(key) ? '••••••••' : ''}
                    />
                  );
                })}
              </div>
            </Card>
          ))}
        </>
      )}
      {save.error ? <Alert>{errorMessage(save.error, 'Spremanje nije uspjelo.')}</Alert> : null}
      {success ? (
        <p role="status" className="text-sm text-emerald-500">
          Postavke su spremljene.
        </p>
      ) : null}
      <Button
        disabled={save.isPending}
        onClick={() => {
          setSuccess(false);
          saveSettings();
        }}
      >
        {save.isPending ? 'Spremanje…' : 'Sačuvaj postavke'}
      </Button>
      {save.isSuccess ? <span className="ml-3 text-sm text-emerald-500">Spremljeno</span> : null}
    </div>
  );
}
