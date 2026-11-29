import { publicMetadata } from '@/lib/public-metadata';
import Link from 'next/link';
import { PublicText } from '../../components/public/PublicText';

export const revalidate = 60;

export async function generateMetadata() {
  return publicMetadata({ bs: 'FK Gračanica — Premium Fan Zona', en: 'FK Gračanica — Premium Fan Zone' }, { bs: 'Premium zona navijača FK Gračanica.', en: 'The FK Gračanica premium fan zone.' });
}

export default function PremiumPage() {
  return (
    <main className="min-h-screen bg-background pb-16 text-text">
      <div className="border-b border-[var(--border-subtle)] bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <h1 className="font-display text-display font-bold"><PublicText bs="Premium Fan Zona" en="Premium Fan Zone" /></h1>
          <p className="mt-2 max-w-2xl text-text-muted">
            <PublicText bs="Otkrij pogodnosti za navijače, klupski shop i načine da podržiš klub." en="Discover fan rewards, the club shop, and ways to support the club." />
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="grid gap-6 md:grid-cols-3">
          <Link href="/premium/loyalty" className="rounded-2xl border border-[var(--border-subtle)] bg-surface p-6 shadow-[var(--shadow-premium)] hover:border-primary/40">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary-light"><PublicText bs="Program vjernosti" en="Rewards" /></p>
            <h3 className="mt-2 font-display text-lg font-bold"><PublicText bs="Moji FK bodovi" en="My FK points" /></h3>
            <p className="mt-2 text-sm text-text-muted"><PublicText bs="Skupljaj bodove za posjete i kupovine." en="Earn points for visits and purchases." /></p>
            <span className="mt-4 inline-flex h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-white"><PublicText bs="Otvori →" en="Explore →" /></span>
          </Link>
          <Link href="/premium/shop" className="rounded-2xl border border-[var(--border-subtle)] bg-surface p-6 shadow-[var(--shadow-premium)] hover:border-primary/40">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary-light"><PublicText bs="Prodavnica" en="Shop" /></p>
            <h3 className="mt-2 font-display text-lg font-bold">FK Shop</h3>
            <p className="mt-2 text-sm text-text-muted"><PublicText bs="Dresovi, šalovi i suveniri. Naruči online." en="Jerseys, scarves, and souvenirs. Order online." /></p>
            <span className="mt-4 inline-flex h-11 items-center rounded-xl bg-surface-deep px-4 text-sm font-semibold text-text"><PublicText bs="Otvori →" en="Explore →" /></span>
          </Link>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-surface p-6 shadow-[var(--shadow-premium)]">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary-light"><PublicText bs="Donacije" en="Donations" /></p>
            <h3 className="mt-2 font-display text-lg font-bold"><PublicText bs="Podrži klub" en="Support the club" /></h3>
            <p className="mt-2 text-sm text-text-muted"><PublicText bs="Podrži omladinski pogon i razvoj stadiona." en="Support youth football and stadium improvements." /></p>
            <span className="mt-4 inline-flex rounded-xl bg-surface-deep px-4 py-2 text-sm font-semibold text-text"><PublicText bs="Uskoro" en="Coming soon" /></span>
          </div>
        </div>

      </div>
    </main>
  );
}
