import type { MetadataRoute } from 'next';
import { DEFAULT_PRIMARY_COLOR } from '../lib/branding';
import { getServerBrokerSettings } from '../lib/api/server';
import { resolveSiteDescription, resolveSiteName } from '../lib/seo';

export const dynamic = 'force-dynamic';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const settings = await getServerBrokerSettings();
  const name = resolveSiteName(settings);
  const description = resolveSiteDescription(settings);

  return {
    name,
    short_name: 'LVG',
    description,
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#121212',
    theme_color: settings?.primaryColor?.trim() || DEFAULT_PRIMARY_COLOR,
    lang: 'es-VE',
    categories: ['business', 'lifestyle'],
    icons: [
      {
        src: '/icons/lvg-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/lvg-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/lvg-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Catálogo de inmuebles',
        short_name: 'Catálogo',
        url: '/',
        icons: [{ src: '/icons/lvg-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Quiero publicar mi inmueble',
        short_name: 'Vender',
        url: '/captacion',
        icons: [{ src: '/icons/lvg-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Solicitar avalúo',
        short_name: 'Avalúo',
        url: '/valuation',
        icons: [{ src: '/icons/lvg-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Contacto',
        short_name: 'Contacto',
        url: '/contacto',
        icons: [{ src: '/icons/lvg-192.png', sizes: '192x192', type: 'image/png' }],
      },
    ],
  };
}
