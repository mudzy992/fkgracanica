'use client';

import { useEffect, useState } from 'react';
import { Button } from '../../../components/ui/button';
import type { CmsSection } from '../../../lib/cms-admin-model';

type Field={key:string;label:string;kind?:'text'|'textarea'|'number'|'boolean'|'select'|'json';options?:{value:string;label:string}[];fallback?:unknown};
const COMMON:Record<string,Field[]>={
  hero:[{key:'foundedYear',label:'Godina osnivanja'},{key:'title',label:'Naslov'},{key:'subtitle',label:'Podnaslov',kind:'textarea'},{key:'backgroundImage',label:'Pozadinska slika'},{key:'backgroundDisplay',label:'Prikaz pozadine',kind:'select',options:[{value:'all',label:'Svugdje'},{value:'desktop',label:'Samo desktop'},{value:'mobile',label:'Samo mobitel'},{value:'none',label:'Bez pozadine'}],fallback:'all'},{key:'showMatches',label:'Prikaži utakmice',kind:'boolean',fallback:true},{key:'showLastResult',label:'Prikaži zadnji rezultat',kind:'boolean',fallback:true},{key:'buttons',label:'CTA dugmad (JSON niz)',kind:'json',fallback:[]}],
  'news-feed':[{key:'title',label:'Naslov'},{key:'mode',label:'Način',kind:'select',options:[{value:'latest',label:'Najnovije'},{value:'featured',label:'Istaknuto'}],fallback:'latest'},{key:'limit',label:'Broj objava',kind:'number',fallback:3},{key:'categoryId',label:'ID kategorije'},{key:'viewAllUrl',label:'URL za sve vijesti'},{key:'viewAllLabel',label:'Tekst linka'}],
  gallery:[{key:'title',label:'Naslov'},{key:'mode',label:'Način',kind:'select',options:[{value:'latest',label:'Najnovije'},{value:'single',label:'Jedna galerija'}],fallback:'latest'},{key:'galleryId',label:'ID galerije'},{key:'limit',label:'Broj slika',kind:'number',fallback:4},{key:'viewAllUrl',label:'URL za sve galerije'},{key:'viewAllLabel',label:'Tekst linka'}],
  sponsors:[{key:'title',label:'Naslov'},{key:'limit',label:'Broj sponzora',kind:'number',fallback:6},{key:'viewAllUrl',label:'URL za sve sponzore'},{key:'viewAllLabel',label:'Tekst linka'}],
  'next-match':[{key:'title',label:'Naslov'},{key:'backgroundImage',label:'Pozadinska slika'},{key:'showLastResult',label:'Prikaži zadnji rezultat',kind:'boolean',fallback:true}],
  'last-result':[{key:'title',label:'Naslov'}],
  'league-table':[{key:'title',label:'Naslov'}],
  'featured-players':[{key:'title',label:'Naslov'},{key:'limit',label:'Broj igrača',kind:'number',fallback:4},{key:'viewAllUrl',label:'URL za sve igrače'}],
  'membership-cta':[{key:'title',label:'Naslov'},{key:'text',label:'Tekst',kind:'textarea'},{key:'buttonLabel',label:'Tekst dugmeta'},{key:'buttonUrl',label:'URL dugmeta'}],
  'tickets-cta':[{key:'mode',label:'Način',kind:'select',options:[{value:'auto',label:'Automatski'},{value:'manual',label:'Ručno'}],fallback:'auto'},{key:'title',label:'Naslov'},{key:'text',label:'Tekst',kind:'textarea'},{key:'buttonLabel',label:'Tekst dugmeta'},{key:'buttonUrl',label:'URL dugmeta'}],
  trophies:[{key:'title',label:'Naslov'},{key:'limit',label:'Broj trofeja',kind:'number',fallback:6},{key:'viewAllUrl',label:'URL za sve trofeje'}],
  newsletter:[{key:'title',label:'Naslov'},{key:'description',label:'Opis',kind:'textarea'}],
  'rich-text':[{key:'html',label:'HTML sadržaj',kind:'textarea'}],
  'custom-html':[{key:'html',label:'HTML sadržaj',kind:'textarea'}],
  'cta-band':[{key:'title',label:'Naslov'},{key:'text',label:'Tekst',kind:'textarea'},{key:'buttons',label:'CTA dugmad (JSON niz)',kind:'json',fallback:[]}],
  'club-about-cta':[],
  'footer-about':[{key:'text',label:'Tekst',kind:'textarea'}],
};

export function CmsWidgetFields({ section, onSave, pending }: { section: CmsSection; onSave: (config: Record<string, unknown>) => void; pending: boolean }) {
  const fields = COMMON[section.widgetType] ?? [];
  const [config, setConfig] = useState<Record<string, unknown>>(section.config ?? {});
  const makeJsonDraft = (source: Record<string, unknown>) => Object.fromEntries(
    fields.filter((field) => field.kind === 'json').flatMap((field) => {
      const bosnian = source[field.key] ?? field.fallback ?? [];
      const english = source[`${field.key}_en`] ?? [];
      return [
        [field.key, JSON.stringify(bosnian, null, 2)],
        [`${field.key}_en`, JSON.stringify(english, null, 2)],
      ];
    }),
  );
  const [jsonDraft, setJsonDraft] = useState<Record<string, string>>(() => makeJsonDraft(section.config ?? {}));
  const [fieldError, setFieldError] = useState('');

  useEffect(() => {
    const next = section.config ?? {};
    setConfig(next);
    setJsonDraft(makeJsonDraft(next));
  }, [section.id, section.config]);

  const set = (key: string, value: unknown) => setConfig((current) => ({ ...current, [key]: value }));
  const setLocalized = (key: string, language: 'bs' | 'en', value: string) => {
    setConfig((current) => {
      const next = { ...current };
      const localeObject = current[key] && typeof current[key] === 'object' ? current[key] as Record<string, unknown> : null;
      const baseValue = localeObject ? localeObject.bs : current[key];
      const englishValue = localeObject ? localeObject.en : current[`${key}_en`];
      const baseText = typeof baseValue === 'string' ? baseValue : '';
      const englishText = typeof englishValue === 'string' ? englishValue : '';
      if (language === 'bs') {
        if (value.length) next[key] = value;
        else delete next[key];
        delete next[`${key}_bs`];
        if (englishText.length) next[`${key}_en`] = englishText;
      } else if (value.length) {
        if (baseText.length) next[key] = baseText;
        else delete next[key];
        next[`${key}_en`] = value;
      } else {
        delete next[`${key}_en`];
      }
      return next;
    });
  };

  const save = () => {
    const next = { ...config };
    for (const field of fields.filter((item) => item.kind === 'json')) {
      for (const key of [field.key, `${field.key}_en`]) {
        const draft = jsonDraft[key] ?? (key === field.key ? JSON.stringify(field.fallback ?? []) : '[]');
        if (!draft.trim() && key.endsWith('_en')) {
          delete next[key];
          continue;
        }
        try {
          next[key] = JSON.parse(draft);
        } catch {
          setFieldError(`${field.label}${key.endsWith('_en') ? ' (English)' : ''} mora biti validan JSON.`);
          return;
        }
      }
    }
    setFieldError('');
    setConfig(next);
    onSave(next);
  };

  return (
    <div className="mt-3 space-y-4">
      <p className="text-xs text-text-muted">Postavke prilagođene widgetu {section.widgetType}. Za tekstualna polja možeš unijeti i opcionalni engleski prevod.</p>
      {fields.map((field) => {
        const rawValue = config[field.key] ?? field.fallback ?? '';
        const localeObject = rawValue && typeof rawValue === 'object' && !Array.isArray(rawValue)
          ? rawValue as Record<string, unknown>
          : null;
        const value = localeObject ? localeObject.bs ?? '' : config[`${field.key}_bs`] ?? rawValue;
        const englishValue = localeObject ? localeObject.en ?? '' : config[`${field.key}_en`] ?? '';
        const supportsEnglish = ['text', 'textarea', 'json'].includes(field.kind ?? 'text');
        const englishField = supportsEnglish ? (
          <label className="mt-3 block text-sm text-text-muted">
            {field.label} (English, optional)
            {field.kind === 'json' ? (
              <textarea rows={4} value={jsonDraft[`${field.key}_en`] ?? '[]'} onChange={(event) => setJsonDraft((current) => ({ ...current, [`${field.key}_en`]: event.target.value }))} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep p-3 font-mono text-xs" />
            ) : field.kind === 'textarea' ? (
              <textarea rows={4} value={String(englishValue)} onChange={(event) => setLocalized(field.key, 'en', event.target.value)} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep p-3" />
            ) : (
              <input type="text" value={String(englishValue)} onChange={(event) => setLocalized(field.key, 'en', event.target.value)} className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3" />
            )}
          </label>
        ) : null;

        if (field.kind === 'boolean') {
          return <label key={field.key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(value)} onChange={(event) => set(field.key, event.target.checked)} />{field.label}</label>;
        }
        if (field.kind === 'select') {
          return <label key={field.key} className="block text-sm">{field.label}<select value={String(value)} onChange={(event) => set(field.key, event.target.value)} className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3">{field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
        }
        if (field.kind === 'json') {
          return <div key={field.key}><label className="block text-sm">{field.label}<textarea rows={4} value={jsonDraft[field.key] ?? '[]'} onChange={(event) => setJsonDraft((current) => ({ ...current, [field.key]: event.target.value }))} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep p-3 font-mono text-xs" /></label>{englishField}</div>;
        }
        if (field.kind === 'textarea') {
          return <div key={field.key}><label className="block text-sm">{field.label}<textarea rows={4} value={String(value)} onChange={(event) => setLocalized(field.key, 'bs', event.target.value)} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep p-3" /></label>{englishField}</div>;
        }
        if (field.kind === 'number') {
          return <label key={field.key} className="block text-sm">{field.label}<input type="number" value={String(value)} min={1} onChange={(event) => set(field.key, Number(event.target.value))} className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3" /></label>;
        }
        return <div key={field.key}><label className="block text-sm">{field.label}<input type="text" value={String(value)} onChange={(event) => setLocalized(field.key, 'bs', event.target.value)} className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3" /></label>{englishField}</div>;
      })}
      {fieldError ? <p role="alert" className="text-sm text-danger">{fieldError}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={pending} onClick={save}>Sačuvaj widget</Button>
        <details className="basis-full"><summary className="cursor-pointer text-xs text-text-muted">Napredna JSON konfiguracija</summary><pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-surface-deep p-3 text-xs">{JSON.stringify(config, null, 2)}</pre></details>
      </div>
    </div>
  );
}
