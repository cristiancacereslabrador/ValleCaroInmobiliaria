import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Outfit } from 'next/font/google';
import './globals.css';
import './editorial-theme.css';
import './mobile-app.css';
import 'pannellum/build/pannellum.css';
import { SiteChrome } from '../components/SiteChrome';
import { PwaRegister } from '../components/PwaRegister';
import { getServerBrokerSettings } from '../lib/api/server';
import { DEFAULT_PRIMARY_COLOR } from '../lib/branding';
import { buildOrganizationJsonLd, buildRootMetadata, safeJsonLd } from '../lib/seo';

export const dynamic = 'force-dynamic';

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getServerBrokerSettings();
  return buildRootMetadata(settings);
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#121212' },
    { media: '(prefers-color-scheme: light)', color: DEFAULT_PRIMARY_COLOR },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getServerBrokerSettings();
  const organizationJsonLd = buildOrganizationJsonLd(settings);

  return (
    <html lang="es-VE" className={`${outfit.variable} ${cormorant.variable}`}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(organizationJsonLd) }}
        />
        <PwaRegister />
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
