'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { getAuthHeader } from '../../../lib/api';
import { getApiUrl } from '../../../lib/media';
import {
  campaignLabel,
  campaignPercent,
  campaignProgress,
  canSendNewsletterCampaign,
  validCampaign,
  type CampaignStatus,
  type NewsletterCampaign,
  type Subscriber,
} from '../../../lib/communications-admin-model';
import { Alert, api, date, errorText, Pager, type PageData } from './communications-shared';

export function SubscribersTab({ canManage }: { canManage: boolean }) {
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const query = new URLSearchParams({ page: String(page), limit: '20' });
  if (search.trim()) query.set('search', search.trim());
  const data = useQuery({
    queryKey: ['newsletter', page, search],
    queryFn: () => api<PageData<Subscriber>>(`/newsletter?${query}`),
  });
  const unsubscribe = useMutation({
    mutationFn: (email: string) =>
      api('/newsletter/unsubscribe', { method: 'POST', body: JSON.stringify({ email }) }),
    onSuccess: async () => client.invalidateQueries({ queryKey: ['newsletter'] }),
  });
  const download = async () => {
    const response = await fetch(`${getApiUrl()}/newsletter/export/csv`, {
      headers: getAuthHeader(),
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(await response.text());
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'newsletter.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          aria-label="Pretraži pretplatnike"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Pretraži email"
          className="min-h-10 min-w-[220px] flex-1 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 text-sm"
        />
        <Button size="sm" variant="outline" onClick={() => void download()}>
          Export CSV
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={data.isFetching}
          onClick={() => void data.refetch()}
        >
          Osvježi
        </Button>
      </div>
      {unsubscribe.error ? (
        <Alert>{errorText(unsubscribe.error, 'Odjava nije uspjela.')}</Alert>
      ) : null}
      {data.isLoading ? (
        <p aria-busy="true" className="p-8 text-center text-sm text-text-muted">
          Učitavanje pretplatnika…
        </p>
      ) : data.error ? (
        <Alert>{errorText(data.error, 'Pretplatnici nisu učitani.')}</Alert>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-surface/50 text-xs text-text-muted">
                <tr>
                  <th className="p-3">Email</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Prijavljen</th>
                  <th className="p-3 text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {(data.data?.data ?? []).map((row) => (
                  <tr key={row.id}>
                    <td className="p-3">{row.email}</td>
                    <td className="p-3">{row.isActive ? 'Aktivan' : 'Neaktivan'}</td>
                    <td className="p-3">{date(row.createdAt)}</td>
                    <td className="p-3 text-right">
                      {canManage && row.isActive ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={unsubscribe.isPending}
                          onClick={() => {
                            if (window.confirm(`Odjaviti pretplatnika ${row.email}?`))
                              unsubscribe.mutate(row.email);
                          }}
                        >
                          Odjavi
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                ))}
                {!data.data?.data?.length ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-text-muted">
                      Nema pretplatnika.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <Pager meta={data.data?.meta} onChange={setPage} disabled={data.isFetching} />
        </Card>
      )}
    </div>
  );
}

export function CampaignsTab({
  canManage,
  canReadSettings,
}: {
  canManage: boolean;
  canReadSettings: boolean;
}) {
  const client = useQueryClient();
  const [subject, setSubject] = useState('');
  const [textBody, setTextBody] = useState('');
  const [ctaEnabled, setCtaEnabled] = useState(false);
  const [ctaLabel, setCtaLabel] = useState('Saznaj više');
  const [ctaUrl, setCtaUrl] = useState('');
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const config = useQuery({
    queryKey: ['settings', 'private'],
    enabled: canReadSettings,
    queryFn: () => api<Record<string, string>>('/settings/private'),
  });
  const campaigns = useQuery({
    queryKey: ['newsletter', 'campaigns'],
    queryFn: () => api<NewsletterCampaign[]>('/newsletter/campaigns'),
    refetchInterval: (query) =>
      query.state.data?.some((item) => item.status === 'SENDING') ? 5000 : false,
  });
  const draft = {
    subject: subject.trim(),
    textBody: textBody.trim(),
    ctaLabel: ctaEnabled ? ctaLabel.trim() : undefined,
    ctaUrl: ctaEnabled ? ctaUrl.trim() : undefined,
  };
  const preview = useMutation({
    mutationFn: () =>
      api<{ html: string }>('/newsletter/campaigns/preview', {
        method: 'POST',
        body: JSON.stringify(draft),
      }),
    onSuccess: (result) => setPreviewHtml(result.html),
  });
  const create = useMutation({
    mutationFn: () =>
      api<NewsletterCampaign>('/newsletter/campaigns', {
        method: 'POST',
        body: JSON.stringify(draft),
      }),
    onSuccess: async () => {
      setSubject('');
      setTextBody('');
      setCtaEnabled(false);
      setPreviewHtml(null);
      await client.invalidateQueries({ queryKey: ['newsletter', 'campaigns'] });
    },
  });
  const send = useMutation({
    mutationFn: (id: string) => api(`/newsletter/campaigns/${id}/send`, { method: 'POST' }),
    onSuccess: async () => client.invalidateQueries({ queryKey: ['newsletter', 'campaigns'] }),
  });
  const blastSetting = config.data?.['newsletter.blastEnabled'];
  const blastOn = blastSetting === 'true';
  const canClickSend = canSendNewsletterCampaign({
    canManage,
    canReadSettings,
    blastEnabledSetting: blastSetting,
    settingsLoading: config.isLoading,
    isPending: send.isPending,
  });
  const ready = validCampaign(subject, textBody, ctaEnabled, ctaLabel, ctaUrl);
  const sendingError = preview.error || create.error || send.error || campaigns.error;
  return (
    <div className="space-y-4">
      {canReadSettings && config.error ? (
        <Alert>{errorText(config.error, 'Postavke slanja nisu učitane.')}</Alert>
      ) : canReadSettings && !config.isLoading && !blastOn ? (
        <p className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-sm text-text-muted">
          Slanje newsletter kampanja je trenutno isključeno u privatnim postavkama sistema.
        </p>
      ) : null}
      {canManage ? (
        <Card className="space-y-3 p-4">
          <h2 className="font-semibold">Nova kampanja</h2>
          <input
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            maxLength={160}
            placeholder="Naslov emaila"
            className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 text-sm"
          />
          <textarea
            rows={6}
            value={textBody}
            onChange={(event) => setTextBody(event.target.value)}
            placeholder="Tekst poruke"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2 text-sm"
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={ctaEnabled}
              onChange={(event) => setCtaEnabled(event.target.checked)}
            />
            Dodaj dugme poziva na akciju
          </label>
          {ctaEnabled ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={ctaLabel}
                onChange={(event) => setCtaLabel(event.target.value)}
                placeholder="Tekst dugmeta"
                className="min-h-10 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 text-sm"
              />
              <input
                type="url"
                value={ctaUrl}
                onChange={(event) => setCtaUrl(event.target.value)}
                placeholder="https://…"
                className="min-h-10 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 text-sm"
              />
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={!canManage || !ready || preview.isPending}
              onClick={() => preview.mutate()}
            >
              {preview.isPending ? 'Priprema…' : 'Pregled'}
            </Button>
            <Button
              size="sm"
              disabled={!canManage || !ready || create.isPending}
              onClick={() => create.mutate()}
            >
              {create.isPending ? 'Spremanje…' : 'Spremi nacrt'}
            </Button>
          </div>
          {previewHtml !== null ? (
            <iframe
              title="Pregled newsletter kampanje"
              sandbox=""
              srcDoc={previewHtml}
              className="h-72 w-full rounded-xl border border-[var(--border-subtle)] bg-white"
            />
          ) : null}
        </Card>
      ) : null}
      {sendingError ? (
        <Alert>{errorText(sendingError, 'Akcija kampanje nije uspjela.')}</Alert>
      ) : null}
      {campaigns.isLoading ? (
        <p aria-busy="true" className="p-6 text-sm text-text-muted">
          Učitavanje kampanja…
        </p>
      ) : campaigns.data ? (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-surface/50 text-xs text-text-muted">
              <tr>
                <th className="p-3">Naslov</th>
                <th className="p-3">Status</th>
                <th className="p-3">Rezultat</th>
                <th className="p-3">Kreirano</th>
                <th className="p-3 text-right">Akcije</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {campaigns.data.map((item) => (
                <tr key={item.id}>
                  <td className="p-3 font-medium">{item.subject}</td>
                  <td className="p-3">{campaignLabel(item.status as CampaignStatus)}</td>
                  <td className="min-w-[190px] p-3">
                    <p className="text-xs">{campaignProgress(item)}</p>
                    {item.status === 'SENDING' ? (
                      <div className="mt-1 h-1.5 overflow-hidden rounded bg-surface-deep">
                        <div
                          className="h-full bg-primary"
                          style={{ width: `${campaignPercent(item)}%` }}
                        />
                      </div>
                    ) : null}
                  </td>
                  <td className="p-3">{date(item.createdAt)}</td>
                  <td className="p-3 text-right">
                    {canManage && item.status === 'DRAFT' ? (
                      <Button
                        size="sm"
                        disabled={!canClickSend}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Poslati kampanju svim aktivnim pretplatnicima?\n\n${item.subject}`,
                            )
                          )
                            send.mutate(item.id);
                        }}
                      >
                        Pošalji
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
              {!campaigns.data.length ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-text-muted">
                    Nema kampanja.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </Card>
      ) : null}
    </div>
  );
}
