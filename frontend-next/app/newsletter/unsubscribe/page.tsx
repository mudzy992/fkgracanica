import { publicMetadata } from '@/lib/public-metadata';
import Link from 'next/link';
import { getApiUrl } from '@/lib/media';
import { Card } from '@/components/ui/card';
import { PublicText } from '@/components/public/PublicText';

export const dynamic = 'force-dynamic';
export async function generateMetadata() {
  return publicMetadata({ bs: 'Odjava s newslettera', en: 'Unsubscribe from newsletter' }, null, { robots: { index: false, follow: false } });
}

async function unsubscribe(token: string) {
  if (!token || token.length > 2048) return false;
  try {
    const response = await fetch(`${getApiUrl()}/newsletter/unsubscribe?token=${encodeURIComponent(token)}`, {
      cache: 'no-store',
    });
    return response.ok;
  } catch {
    return false;
  }
}

export default async function NewsletterUnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const success = await unsubscribe(token ?? '');

  return (
    <main className="mx-auto grid min-h-[60dvh] max-w-3xl place-items-center px-4 py-12 sm:px-6">
      <Card className="w-full max-w-xl p-6 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">FK Gračanica · Newsletter</p>
        <h1 className="mt-3 font-display text-2xl font-bold">{success ? <PublicText bs="Uspješno ste odjavljeni" en="You have been unsubscribed" /> : <PublicText bs="Odjavu nije moguće potvrditi" en="We could not confirm your unsubscribe request" />}</h1>
        <p className="mt-3 text-sm leading-6 text-text-muted">
          {success
            ? <PublicText bs="Vaša adresa je uklonjena sa liste za slanje. Ako se predomislite, možete se ponovo prijaviti putem klupskih stranica." en="Your address has been removed from the mailing list. If you change your mind, you can subscribe again on the club website." />
            : <PublicText bs="Link za odjavu nedostaje, istekao je ili trenutno nije dostupan. Možete pokušati ponovo iz poruke koju ste primili." en="The unsubscribe link is missing, expired, or temporarily unavailable. You can try again using the link in your email." />}
        </p>
        <Link href="/" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-primary px-4 font-semibold text-white transition hover:bg-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          <PublicText bs="Povratak na početnu" en="Back to home" />
        </Link>
      </Card>
    </main>
  );
}
