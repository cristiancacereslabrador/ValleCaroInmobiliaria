import { getServerBrokerSettings, getServerPublishedProperties } from '../lib/api/server';
import { CatalogClient } from '../components/CatalogClient';
import {
  buildCollectionJsonLd,
  buildFaqJsonLd,
  resolveSiteDescription,
  resolveSiteName,
  safeJsonLd,
} from '../lib/seo';
import { HOME_FAQS } from '../lib/seoLandings';

export const dynamic = 'force-dynamic';

export default async function CatalogPage({
  searchParams,
}: {
  searchParams?: { q?: string };
}) {
  const [properties, settings] = await Promise.all([
    getServerPublishedProperties(),
    getServerBrokerSettings(),
  ]);

  const collectionJsonLd = buildCollectionJsonLd({
    name: `Propiedades en venta y alquiler en San Cristóbal, Táchira | ${resolveSiteName(settings)}`,
    description: resolveSiteDescription(settings),
    path: '/',
    properties,
  });

  const faqJsonLd = buildFaqJsonLd(HOME_FAQS);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(collectionJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }}
      />
      <CatalogClient
        initialProperties={properties}
        initialSettings={settings}
        initialQuery={typeof searchParams?.q === 'string' ? searchParams.q : ''}
      />
    </>
  );
}
