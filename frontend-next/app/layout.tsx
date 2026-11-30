import type { Metadata, Viewport } from 'next';
import { CartProvider } from '@/lib/cart';
import { PublicShell } from '@/components/public/PublicShell';
import { PublicLanguageProvider } from '@/components/public/PublicLanguageProvider';
import { getPublicEnv } from '@/lib/env';
import { THEME_INIT_SCRIPT } from '@/lib/theme';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(getPublicEnv().siteUrl),
  title: 'FK Gračanica',
  description: 'Zvanična web stranica FK Gračanica — vijesti, utakmice, liga, galerija i zajednica kluba.',
  applicationName: 'FK Gračanica',
  appleWebApp: { capable: true, title: 'FK Gračanica', statusBarStyle: 'black-translucent' },
  icons: { icon: [{ url: '/icon.svg', type: 'image/svg+xml' }, { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }], apple: '/apple-icon.png' },
  openGraph: {
    type: 'website',
    locale: 'bs_BA',
    siteName: 'FK Gračanica',
    title: 'FK Gračanica',
    description: 'Zvanična web stranica FK Gračanica — vijesti, utakmice, liga, galerija i zajednica kluba.',
    images: [{ url: '/icons/icon-512.png', width: 512, height: 512, alt: 'FK Gračanica' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FK Gračanica',
    description: 'Zvanična web stranica FK Gračanica — vijesti, utakmice, liga, galerija i zajednica kluba.',
  },
};

export const viewport: Viewport = { themeColor: '#050a14', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bs" className="dark" data-theme="dark" suppressHydrationWarning>
      <head>
        <script
          id="fk-theme-init"
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body className="font-sans antialiased bg-background text-text min-h-dvh">
        <PublicLanguageProvider initialLanguage="bs">
          <CartProvider>
            <PublicShell>{children}</PublicShell>
          </CartProvider>
        </PublicLanguageProvider>
      </body>
    </html>
  );
}
