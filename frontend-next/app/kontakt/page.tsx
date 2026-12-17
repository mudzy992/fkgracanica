import { staticPublicMetadata } from '@/lib/public-metadata';
import KontaktClient from './KontaktClient';
import { ContactCinematicHero } from '@/components/public/contact/ContactCinematicHero';

export const revalidate = 60;

export const metadata = staticPublicMetadata(
  { bs: 'FK Gračanica — Kontakt', en: 'FK Gračanica — Contact' },
  { bs: 'Kontaktiraj FK Gračanica', en: 'Contact FK Gračanica' },
  { alternates: { canonical: '/kontakt' } },
);

export default function KontaktPage() {
  return (
    <div className="pb-16 sm:pb-20">
      <ContactCinematicHero />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <KontaktClient />
      </div>
    </div>
  );
}
