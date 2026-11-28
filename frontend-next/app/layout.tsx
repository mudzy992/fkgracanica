import type { Metadata } from 'next';
import './globals.css';
import { CartProvider } from '@/lib/cart';
import { PublicShell } from '@/components/public/PublicShell';

export const metadata: Metadata = {
  title: {
    default: 'FK Gračanica — Zvanična stranica kluba',
    template: '%s | FK Gračanica',
  },
  description: 'Novosti, prvi tim, takmičenja i dešavanja FK Gračanica.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bs" className="dark">
      <body className="bg-background text-text antialiased">
        <CartProvider>
          <PublicShell>{children}</PublicShell>
        </CartProvider>
      </body>
    </html>
  );
}
