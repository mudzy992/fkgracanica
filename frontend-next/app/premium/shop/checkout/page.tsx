import { publicMetadata } from '@/lib/public-metadata';
import Link from 'next/link';
import CheckoutClient from './CheckoutClient';
import { PublicText } from '../../../../components/public/PublicText';

export const revalidate = 60;

export async function generateMetadata() {
  return publicMetadata({ bs: 'FK Gračanica — Checkout', en: 'FK Gračanica — Checkout' }, { bs: 'Nastavi na sigurno plaćanje narudžbe.', en: 'Continue to secure checkout for your order.' });
}

export default function CheckoutPage() {
  return (
    <main className="min-h-screen bg-background pb-16 text-text">
      <div className="border-b border-[var(--border-subtle)] bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <Link href="/premium/shop/cart" className="text-xs text-text-muted hover:text-white">
            ← <PublicText bs="Korpa" en="Cart" />
          </Link>
          <h1 className="font-display text-display font-bold"><PublicText bs="Plaćanje" en="Checkout" /></h1>
          <p className="mt-2 text-sm text-text-muted"><PublicText bs="Dostupni načini plaćanja: Stripe, Monri i PayPal." en="Available payment methods: Stripe, Monri, and PayPal." /></p>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <CheckoutClient />
      </div>
    </main>
  );
}
