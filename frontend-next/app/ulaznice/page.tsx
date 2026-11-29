import { publicMetadata } from '@/lib/public-metadata';
import { PublicText } from '../../components/public/PublicText';

export const revalidate = 60;

export async function generateMetadata() {
  return publicMetadata({ bs: 'FK Gračanica — Ulaznice', en: 'FK Gračanica — Tickets' }, { bs: 'Kupovina ulaznica za utakmice FK Gračanica', en: 'Buy tickets for FK Gračanica matches' });
}

export default function UlaznicePage() {
  return (
    <main className="min-h-screen bg-background pb-16 text-text">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <h1 className="font-display text-display font-bold"><PublicText bs="Ulaznice" en="Tickets" /></h1>
          <p className="mt-2 text-text-muted"><PublicText bs="Rezerviši mjesto na stadionu." en="Reserve your place at the stadium." /></p>
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="glass-premium rounded-2xl border border-border bg-surface p-6 sm:p-8">
          <h2 className="font-display text-h2 font-bold"><PublicText bs="Prodaja ulaznica" en="Ticket sales" /></h2>
          <p className="mt-3 text-text-muted">
            <PublicText bs="Ulaznice su dostupne online i na blagajni stadiona Luke. Podržani načini plaćanja: Stripe, PayPal i Monri." en="Tickets are available online and at the Luke stadium ticket office. Supported payment methods: Stripe, PayPal, and Monri." />
          </p>
          <div className="mt-6 rounded-xl bg-surface-deep p-4">
            <p className="text-sm font-semibold"><PublicText bs="Stadion Luke" en="Luke Stadium" /></p>
            <p className="text-sm text-text-muted"><PublicText bs="Gračanica · Kapacitet 3.000" en="Gračanica · Capacity 3,000" /></p>
            <p className="mt-2 text-xs text-text-muted"><PublicText bs="Radno vrijeme blagajne: 10:00–18:00, dan utakmice do 20:00" en="Ticket office hours: 10:00–18:00, until 20:00 on match days" /></p>
          </div>
        </div>
      </div>
    </main>
  );
}
