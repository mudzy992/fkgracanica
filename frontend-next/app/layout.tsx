import type { Metadata } from 'next';
import './globals.css';
import { CartProvider } from '@/lib/cart';
import { PublicShell } from '@/components/public/PublicShell';
import { PublicLanguageProvider } from '@/components/public/PublicLanguageProvider';
import { getRequestPublicLanguage } from '@/lib/public-language-server';

export const metadata: Metadata = {
  title: {
    default: 'FK Gračanica — Zvanična stranica kluba',
    template: '%s | FK Gračanica',
  },
  description: 'Novosti, prvi tim, takmičenja i dešavanja FK Gračanica.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const language = await getRequestPublicLanguage();
  return (
    <html lang={language} className="dark">
      <body className="bg-background text-text antialiased">
        <PublicLanguageProvider initialLanguage={language}>
          <CartProvider>
            <PublicShell>{children}</PublicShell>
          </CartProvider>
        </PublicLanguageProvider>
      </body>
    </html>
  );
}
