'use client';

import { usePublicLanguage } from './PublicLanguageProvider';

export function PublicText({ bs, en }: { bs: string; en: string }) {
  const { language } = usePublicLanguage();
  return <>{language === 'en' ? en : bs}</>;
}
