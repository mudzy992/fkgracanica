import type { Metadata } from 'next';
import { getRequestPublicLanguage } from './public-language-server';

type PublicMetadataOptions = Pick<Metadata, 'alternates' | 'robots'>;

function buildMetadata(
  localizedTitle: string,
  localizedDescription: string | undefined,
  options: PublicMetadataOptions,
): Metadata {
  const canonical =
    typeof options.alternates?.canonical === 'string' ? options.alternates.canonical : undefined;

  return {
    ...options,
    title: localizedTitle,
    ...(localizedDescription ? { description: localizedDescription } : {}),
    openGraph: {
      type: 'website',
      locale: 'bs_BA',
      siteName: 'FK Gračanica',
      ...(canonical ? { url: canonical } : {}),
      title: localizedTitle,
      ...(localizedDescription ? { description: localizedDescription } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: localizedTitle,
      ...(localizedDescription ? { description: localizedDescription } : {}),
    },
  };
}

/** Static/ISR-safe metadata (no cookies() call; uses default Bosnian metadata). */
export function staticPublicMetadata(
  title: { bs: string; en: string },
  description: { bs: string; en: string } | null,
  options: PublicMetadataOptions = {},
): Metadata {
  return buildMetadata(title.bs, description?.bs, options);
}

/** Localize route SEO from the same cookie-backed preference used during SSR (dynamic routes). */
export async function publicMetadata(
  title: { bs: string; en: string },
  description: { bs: string; en: string } | null,
  options: PublicMetadataOptions = {},
): Promise<Metadata> {
  const language = await getRequestPublicLanguage();
  return buildMetadata(title[language], description?.[language], options);
}
