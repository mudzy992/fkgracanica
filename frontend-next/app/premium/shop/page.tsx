import { publicMetadata } from '@/lib/public-metadata';
import Link from 'next/link';
import { AddToCart } from './ShopClient';
import { SHOP_PRODUCTS } from '@/lib/shop-products';
import { PublicText } from '../../../components/public/PublicText';

export const revalidate = 60;

export async function generateMetadata() {
  return publicMetadata({ bs: 'FK Gračanica — Shop', en: 'FK Gračanica — Shop' }, { bs: 'Klupski dresovi, šalovi i suveniri.', en: 'Official club shirts, scarves, and souvenirs.' });
}

export default function ShopPage() {
  return (
    <main className="min-h-screen bg-background pb-16 text-text">
      <div className="border-b border-[var(--border-subtle)] bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <Link href="/premium" className="text-xs text-text-muted hover:text-white">
            ← <PublicText bs="Premium" en="Premium" />
          </Link>
          <h1 className="font-display text-display font-bold">FK Shop</h1>
          <p className="mt-2 max-w-2xl text-text-muted"><PublicText bs="Dresovi, šalovi i suveniri. Dodaj proizvode u korpu i nastavi na plaćanje." en="Jerseys, scarves, and souvenirs. Add products to your cart and continue to checkout." /></p>
          <div className="mt-4 flex gap-3">
            <Link href="/premium/shop/cart" className="inline-flex h-11 items-center rounded-xl bg-primary px-6 text-sm font-semibold text-white">
              <PublicText bs="Korpa" en="Cart" />
            </Link>
            <Link href="/premium/shop/checkout" className="inline-flex h-11 items-center rounded-xl bg-surface-deep px-6 text-sm font-semibold">
              <PublicText bs="Plaćanje" en="Checkout" />
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SHOP_PRODUCTS.map((p) => (
            <div key={p.id} className="rounded-2xl border border-[var(--border-subtle)] bg-surface p-5 shadow-[var(--shadow-premium)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-text-muted">{p.id}</span>
                {p.tag ? <span className="rounded-full bg-primary px-2 py-1 text-xs font-semibold text-white"><PublicText bs={p.tag} en={p.tag === 'Hit' ? 'Best seller' : p.tag === 'Novo' ? 'New' : 'Popular'} /></span> : null}
              </div>
              <div className="mt-3 h-28 rounded-xl bg-surface-deep" aria-hidden />
              <h3 className="mt-3 font-display font-bold"><PublicText bs={p.nameBs} en={p.nameEn} /></h3>
              <p className="text-sm font-semibold text-primary-light">{p.price}</p>
              <AddToCart id={p.id} nameBs={p.nameBs} nameEn={p.nameEn} priceKm={p.priceKm} />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
