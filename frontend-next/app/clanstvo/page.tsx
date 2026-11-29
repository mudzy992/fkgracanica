import { publicMetadata } from '@/lib/public-metadata';
import { PublicText } from '../../components/public/PublicText';

export const revalidate = 60;

export async function generateMetadata() {
  return publicMetadata({ bs: 'FK Gračanica — Članstvo', en: 'FK Gračanica — Membership' }, { bs: 'Učlani se u FK Gračanica', en: 'Join FK Gračanica' });
}

export default function ClanstvoPage() {
  return (
    <main className="min-h-screen bg-background pb-16 text-text">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <h1 className="font-display text-display font-bold"><PublicText bs="Članstvo" en="Membership" /></h1>
          <p className="mt-2 text-text-muted"><PublicText bs="Postani dio kluba — podrži FK Gračanica." en="Become part of the club and support FK Gračanica." /></p>
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="glass-premium rounded-2xl border border-border bg-surface p-6 sm:p-8">
          <h2 className="font-display text-h2 font-bold"><PublicText bs="Učlani se" en="Join the club" /></h2>
          <p className="mt-3 text-text-muted">
            <PublicText bs="Članstvo u FK Gračanica donosi brojne pogodnosti — popuste na ulaznice, pravo glasa na skupštini i ponos pripadnosti." en="Membership at FK Gračanica brings many benefits, including ticket discounts, voting rights at the assembly, and the pride of belonging." />
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-surface-deep p-4 text-center">
              <p className="text-2xl font-bold text-primary-light">50 KM</p>
              <p className="text-xs uppercase tracking-wider text-text-muted"><PublicText bs="Godišnje" en="Per year" /></p>
            </div>
            <div className="rounded-xl bg-surface-deep p-4 text-center">
              <p className="text-2xl font-bold text-primary-light">20%</p>
              <p className="text-xs uppercase tracking-wider text-text-muted"><PublicText bs="Popust" en="Discount" /></p>
            </div>
            <div className="rounded-xl bg-surface-deep p-4 text-center">
              <p className="text-2xl font-bold text-primary-light">∞</p>
              <p className="text-xs uppercase tracking-wider text-text-muted"><PublicText bs="Ponos" en="Pride" /></p>
            </div>
          </div>
          <p className="mt-6 text-sm text-text-muted">
            <PublicText bs="Prijava i plaćanje članstva dostupni su u mobilnoj aplikaciji i na šalteru stadiona." en="You can join and pay for membership in the mobile app or at the stadium ticket office." />
          </p>
          <a href="/aplikacija" className="mt-6 inline-flex rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white">
            <PublicText bs="Preuzmi aplikaciju" en="Download the app" />
          </a>
        </div>
      </div>
    </main>
  );
}
