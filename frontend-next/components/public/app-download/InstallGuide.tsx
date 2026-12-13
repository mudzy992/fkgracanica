'use client';
import { useEffect, useState } from 'react';
import { usePublicLanguage } from '@/components/public/PublicLanguageProvider';
import { ChromePageScreen, ChromeWarnScreen, NotifScreen } from './chrome-screens';
import { InstallerScreen, UnknownAppsScreen } from './android-screens';
import { PhoneFrame } from './phone-frame';
import { translations } from './translations';

export function InstallGuide({ version }: { version: string }) {
  const { language } = usePublicLanguage();
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const messages = translations[language === 'en' ? 'en' : 'bs'];
  const t = (key: string, opts?: Record<string, string>) => {
    const parts = key.replace(/^appDownload\./, '').split('.');
    let value: unknown = messages;
    for (const part of parts) value = value && typeof value === 'object' ? (value as Record<string, unknown>)[part] : undefined;
    return typeof value === 'string' ? value.replace(/\{\{(\w+)\}\}/g, (_, name: string) => opts?.[name] ?? '') : key;
  };
  const screens = [<ChromePageScreen key="1" version={version} t={t} />, <ChromePageScreen key="2" version={version} t={t} highlight />, <ChromeWarnScreen key="3" version={version} t={t} />, <NotifScreen key="4" version={version} t={t} />, <UnknownAppsScreen key="5" t={t} />, <InstallerScreen key="6" version={version} clubName="FK Gračanica" t={t} />];
  return <div className="glass-card rounded-2xl border border-[var(--border-subtle)] p-6 shadow-sm sm:p-8"><h2 className="font-display text-xl font-bold text-text sm:text-2xl">{t('appDownload.guideTitle')}</h2><p className="mt-1 text-sm text-text-muted">{t('appDownload.mock.caption')}</p><ol className="mt-8 space-y-10">{screens.map((screen, i) => <li key={i} className="grid items-center gap-6 border-b border-[var(--border-subtle)] pb-10 last:border-0 last:pb-0 md:grid-cols-[1fr_auto]"><div className="flex gap-4"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">{i + 1}</span><p className="pt-1 text-sm leading-relaxed text-text-muted sm:text-base">{t(`appDownload.step${i + 1}`, { version })}</p></div><PhoneFrame>{mounted ? screen : null}</PhoneFrame></li>)}</ol><div className="mt-6 space-y-2 border-t border-[var(--border-subtle)] pt-6 text-sm text-text-muted"><p>{t('appDownload.playProtect')}</p><p>{t('appDownload.iosNote')}</p><p>{t('appDownload.pwaNote')}</p></div></div>;
}
