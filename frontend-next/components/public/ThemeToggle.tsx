'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import {
  applyTheme,
  normalizeTheme,
  persistTheme,
  readStoredTheme,
  THEME_STORAGE_KEY,
  type ThemeMode,
} from '@/lib/theme';

export function ThemeToggle({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const current =
      normalizeTheme(document.documentElement.dataset.theme) ?? readStoredTheme();
    setTheme(current);
    setMounted(true);

    const onStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      const next = normalizeTheme(event.newValue) ?? readStoredTheme();
      applyTheme(next);
      setTheme(next);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const nextTheme: ThemeMode = theme === 'dark' ? 'light' : 'dark';
  const label =
    theme === 'dark' ? 'Prebaci na svijetlu temu' : 'Prebaci na tamnu temu';

  const handleToggle = () => {
    persistTheme(nextTheme);
    setTheme(nextTheme);
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={handleToggle}
        aria-label={label}
        aria-pressed={mounted ? theme === 'light' : undefined}
        className={`inline-flex h-11 w-11 items-center justify-center rounded-xl text-text-muted transition hover:bg-surface-deep hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${className}`}
      >
        {mounted && theme === 'light' ? (
          <Moon aria-hidden className="h-5 w-5" />
        ) : (
          <Sun aria-hidden className="h-5 w-5" />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label}
      aria-pressed={mounted ? theme === 'light' : undefined}
      className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-3 text-left text-sm font-semibold text-text-muted transition hover:bg-surface-deep hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${className}`}
    >
      {mounted && theme === 'light' ? (
        <>
          <Moon aria-hidden className="h-4 w-4" />
          <span>Tamna tema</span>
        </>
      ) : (
        <>
          <Sun aria-hidden className="h-4 w-4" />
          <span>Svijetla tema</span>
        </>
      )}
    </button>
  );
}
