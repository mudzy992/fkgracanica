import { staticPublicMetadata } from '@/lib/public-metadata';
import KontaktClient from './KontaktClient';
import { PublicText } from '../../components/public/PublicText';

export const revalidate = 60;

export const metadata = staticPublicMetadata(
  { bs: 'FK Gračanica — Kontakt', en: 'FK Gračanica — Contact' },
  { bs: 'Kontaktiraj FK Gračanica', en: 'Contact FK Gračanica' },
  { alternates: { canonical: '/kontakt' } },
);

export default function KontaktPage() {
  return (
    <main className="min-h-screen bg-background pb-16 text-text">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <h1 className="font-display text-display font-bold"><PublicText bs="Kontakt" en="Contact" /></h1>
          <p className="mt-2 text-text-muted"><PublicText bs="Pošalji poruku klubu." en="Send the club a message." /></p>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <KontaktClient />
      </div>
    </main>
  );
}
