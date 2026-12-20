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
  params: { shortId: string };
}): Promise<Metadata> {
  const shortId = extractPropertyShortId(params.shortId);
  const [property, settings] = await Promise.all([
    shortId ? getServerPropertyByShortId(shortId) : Promise.resolve(null),
    getServerBrokerSettings(),
  ]);

  if (!property) {
    return buildPageMetadata({
      title: 'Propiedad no encontrada',
      description: 'Explora las propiedades disponibles en San Cristóbal, Táchira.',
      path: `/p/${params.shortId}`,
      settings,
      noIndex: true,
    });
  }

  const metadata = buildPropertyMetadata(property, settings);
  return {
    ...metadata,
    // El enlace corto comparte la tarjeta Open Graph instantánea sin redirecciones
    // (ideal para Estados de texto de WhatsApp y Stickers de Instagram),
    // mientras Google consolida el posicionamiento en la URL canónica `/propiedad/...`.
    robots:
      property.listingStatus === ListingStatus.PUBLISHED
        ? { index: false, follow: true }
        : { index: false, follow: false },
  };
}

export default async function ShortPropertyDetailPage({
  params,
}: {
  params: { shortId: string };
}) {
  const shortId = extractPropertyShortId(params.shortId);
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
