'use client';

import { usePublicLanguage } from './PublicLanguageProvider';

type PublicSearchInputProps = {
  name: string;
  defaultValue?: string;
  className?: string;
};

export function PublicSearchInput({ name, defaultValue, className }: PublicSearchInputProps) {
  const { language } = usePublicLanguage();
  const isEnglish = language === 'en';

  return (
    <input
      name={name}
      defaultValue={defaultValue}
      placeholder={isEnglish ? 'Search news, players, matches...' : 'Pretraži vijesti, igrače, utakmice...'}
      aria-label={isEnglish ? 'Search term' : 'Unesi pojam za pretragu'}
      className={className}
    />
  );
}
