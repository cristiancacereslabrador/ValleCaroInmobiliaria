import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ListingStatus } from '../../../lib/api/types';
import { getServerBrokerSettings, getServerPropertyByShortId } from '../../../lib/api/server';
import {
  buildPageMetadata,
  buildPropertyJsonLd,
  buildPropertyMetadata,
  safeJsonLd,
} from '../../../lib/seo';
import { extractPropertyShortId } from '../../../lib/propertyUrl';
import { PropertyDetailClient } from '../../properties/[id]/PropertyDetailClient';

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const shortId = extractPropertyShortId(params.slug);
  const [property, settings] = await Promise.all([
    shortId ? getServerPropertyByShortId(shortId) : Promise.resolve(null),
    getServerBrokerSettings(),
  ]);

  if (!property) {
    return buildPageMetadata({
      title: 'Propiedad no encontrada',
      description: 'Explora las propiedades disponibles en San Cristóbal, Táchira.',
      path: `/propiedad/${params.slug}`,
      settings,
      noIndex: true,
    });
  }

  return buildPropertyMetadata(property, settings);
}

export default async function FriendlyPropertyDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const shortId = extractPropertyShortId(params.slug);
  if (!shortId) {
    notFound();
  }

  const [property, settings] = await Promise.all([
    getServerPropertyByShortId(shortId),
    getServerBrokerSettings(),
  ]);

  if (!property) {
    notFound();
  }

  const jsonLd =
    property.listingStatus === ListingStatus.PUBLISHED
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
        id={property.id}
        initialProperty={property}
        initialSettings={settings}
      />
    </>
  );
}
