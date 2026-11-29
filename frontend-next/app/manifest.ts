import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'FK Gračanica',
    short_name: 'FK Gračanica',
    description: 'Službena web stranica FK Gračanica',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#050a14',
    theme_color: '#1E3A8A',
    lang: 'bs',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
