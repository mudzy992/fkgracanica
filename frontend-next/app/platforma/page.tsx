import { publicMetadata } from '@/lib/public-metadata';
import { ShowcaseClient } from './ShowcaseClient';
import type { ShowcasePayload } from '../../lib/showcase';
import { getApiUrl } from '../../lib/media';
import { PublicText } from '../../components/public/PublicText';
import { getRequestPublicLanguage } from '../../lib/public-language-server';
import { localizeCmsValue } from '../../lib/cms-localization';

export const dynamic = 'force-dynamic';
export async function generateMetadata() {
  return publicMetadata({ bs: 'Digitalna platforma FK Gračanica', en: 'FK Gračanica Digital Platform' }, { bs: 'Pregled digitalne platforme FK Gračanica — javni web, administracija i mobilna aplikacija.', en: 'Explore the FK Gračanica digital platform — public website, administration, and mobile app.' }, { alternates: { canonical: '/platforma' } });
}

async function getShowcase(): Promise<ShowcasePayload | null> {
  try {
    const response = await fetch(`${getApiUrl()}/public/showcase`, { cache: 'no-store' });
    if (!response.ok) return null;
    return await response.json() as ShowcasePayload;
  } catch {
    return null;
  }
}

export default async function ShowcasePage() {
  const language = await getRequestPublicLanguage();
  const payload = localizeCmsValue(await getShowcase(), language) as ShowcasePayload | null;
  if (!payload) return <main className="grid min-h-[70vh] place-items-center bg-slate-950 px-5 text-center text-white"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-300">FK Gračanica</p><h1 className="mt-3 font-display text-3xl font-bold"><PublicText bs="Prezentacija trenutno nije dostupna" en="The presentation is temporarily unavailable" /></h1><p className="mt-3 text-sm text-white/60"><PublicText bs="Pokušajte ponovo za nekoliko trenutaka." en="Please try again in a few moments." /></p></div></main>;
  return <ShowcaseClient payload={payload} />;
}
