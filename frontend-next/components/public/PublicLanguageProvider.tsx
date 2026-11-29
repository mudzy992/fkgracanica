'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  normalizePublicLanguage,
  persistPublicLanguage,
  persistPublicLanguageCookie,
  PUBLIC_LANGUAGE_KEY,
  readPublicLanguage,
  togglePublicLanguage,
  type PublicLanguage,
} from '@/lib/public-language';

interface PublicLanguageContextValue {
  language: PublicLanguage;
  toggleLanguage: () => void;
}

const PublicLanguageContext = createContext<PublicLanguageContextValue>({
  language: 'bs',
  toggleLanguage: () => undefined,
});

export function PublicLanguageProvider({ children, initialLanguage = 'bs' }: { children: React.ReactNode; initialLanguage?: PublicLanguage }) {
  const [language, setLanguage] = useState<PublicLanguage>(initialLanguage);

  useEffect(() => {
    const savedLanguage = readPublicLanguage();
    setLanguage(savedLanguage);
    persistPublicLanguageCookie(savedLanguage);

    const onStorage = (event: StorageEvent) => {
      if (event.key === PUBLIC_LANGUAGE_KEY) {
        const nextLanguage = normalizePublicLanguage(event.newValue);
        setLanguage(nextLanguage);
        persistPublicLanguageCookie(nextLanguage);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const toggleLanguage = useCallback(() => {
    const nextLanguage = togglePublicLanguage(language);
    persistPublicLanguage(nextLanguage);
    persistPublicLanguageCookie(nextLanguage);
    setLanguage(nextLanguage);
  }, [language]);

  const value = useMemo(() => ({ language, toggleLanguage }), [language, toggleLanguage]);
  return <PublicLanguageContext.Provider value={value}>{children}</PublicLanguageContext.Provider>;
}

export function usePublicLanguage() {
  return useContext(PublicLanguageContext);
}
