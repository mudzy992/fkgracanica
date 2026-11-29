import type { Metadata } from 'next';
import { getRequestPublicLanguage } from './public-language-server';

type PublicMetadataOptions = Pick<Metadata, 'alternates' | 'robots'>;

/** Localize route SEO from the same cookie-backed preference used during SSR. */
export async function publicMetadata(
  title: { bs: string; en: string },
  description: { bs: string; en: string } | null,
  options: PublicMetadataOptions = {},
): Promise<Metadata> {
  const language = await getRequestPublicLanguage();
  const localizedTitle = title[language];
  const localizedDescription = description?.[language];

  return {
    ...options,
    title: localizedTitle,
    ...(localizedDescription ? { description: localizedDescription } : {}),
    openGraph: {
      type: 'website',
      title: localizedTitle,
      ...(localizedDescription ? { description: localizedDescription } : {}),
    },
  };
}
