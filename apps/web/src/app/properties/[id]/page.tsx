import type { Metadata } from 'next';
import { ListingStatus } from '../../../lib/api/types';
import { getServerBrokerSettings, getServerProperty } from '../../../lib/api/server';
import {
  buildPageMetadata,
  buildPropertyJsonLd,
  buildPropertyMetadata,
  safeJsonLd,
} from '../../../lib/seo';
import { PropertyDetailClient } from './PropertyDetailClient';

export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  const [property, settings] = await Promise.all([
    getServerProperty(params.id),
    getServerBrokerSettings(),
  ]);

  if (!property) {
    return buildPageMetadata({
      title: 'Propiedad',
      description: 'Consulta las propiedades disponibles en San Cristóbal, Táchira.',
      path: `/properties/${params.id}`,
      settings,
      noIndex: true,
    });
  }

  return buildPropertyMetadata(property, settings);
}

export default async function PropertyDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const [property, settings] = await Promise.all([
    getServerProperty(params.id),
    getServerBrokerSettings(),
  ]);

  const jsonLd =
    property && property.listingStatus === ListingStatus.PUBLISHED
      ? buildPropertyJsonLd(property, settings)
      : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
        />
      )}
      <PropertyDetailClient
        id={params.id}
        initialProperty={property}
        initialSettings={settings}
      />
    </>
  );
}
