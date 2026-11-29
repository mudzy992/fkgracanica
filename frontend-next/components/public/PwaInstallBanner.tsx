'use client';

import { useEffect, useState } from 'react';
import { usePublicLanguage } from './PublicLanguageProvider';

const STORAGE_KEY = 'fk_pwa_install_dismissed';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export function PwaInstallBanner() {
  const { language } = usePublicLanguage();
  const isEnglish = language === 'en';
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    try {
      setHidden(window.localStorage.getItem(STORAGE_KEY) === '1');
    } catch {
      setHidden(false);
    }

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
  }, []);

  if (hidden || !installPrompt) return null;

  const dismiss = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // Dismissal still works when storage is unavailable or blocked.
    }
    setHidden(true);
  };

  const install = async () => {
    const prompt = installPrompt;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    setInstallPrompt(null);
    if (outcome === 'accepted') dismiss();
  };

  return (
    <aside
      aria-label={isEnglish ? 'Install app' : 'Instalacija aplikacije'}
      className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-6xl px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-background/95 px-4 py-3 shadow-lg backdrop-blur-md">
        <p className="text-sm text-text">{isEnglish ? 'Install FK Gračanica on your home screen.' : 'Instaliraj FK Gračanica na početni ekran.'}</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={dismiss}
            className="min-h-11 rounded-lg border border-[var(--border-subtle)] px-4 text-sm font-medium text-text hover:bg-surface-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            {isEnglish ? 'Not now' : 'Ne sada'}
          </button>
          <button
            type="button"
            onClick={() => void install()}
            className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {isEnglish ? 'Install' : 'Instaliraj'}
          </button>
        </div>
      </div>
    </aside>
  );
}
