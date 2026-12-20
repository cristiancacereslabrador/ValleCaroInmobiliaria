import { getServerBrokerSettings, getServerPublishedProperties } from '../lib/api/server';
import {
  MediaType,
  OperationType,
  PropertyType,
  type Property,
  type PropertyFilters,
} from '../lib/api/types';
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

type CatalogSearchParams = {
  q?: string;
  zona?: string;
  operacion?: string;
  tipo?: string;
  min?: string;
  max?: string;
  hab?: string;
  orden?: string;
};

function parseInitialFilters(searchParams?: CatalogSearchParams): PropertyFilters {
  if (!searchParams) return {};
  const filters: PropertyFilters = {};

  if (
    searchParams.operacion === OperationType.SALE ||
    searchParams.operacion === OperationType.RENT
  ) {
    filters.operationType = searchParams.operacion;
  }
  if (
    searchParams.tipo &&
    (Object.values(PropertyType) as string[]).includes(searchParams.tipo)
  ) {
    filters.type = searchParams.tipo as PropertyType;
  }
  const minPrice = Number(searchParams.min);
  if (searchParams.min && !Number.isNaN(minPrice) && minPrice > 0) {
    filters.minPrice = minPrice;
  }
  const maxPrice = Number(searchParams.max);
  if (searchParams.max && !Number.isNaN(maxPrice) && maxPrice > 0) {
    filters.maxPrice = maxPrice;
  }
  const minBedrooms = Number(searchParams.hab);
  if (searchParams.hab && !Number.isNaN(minBedrooms) && minBedrooms > 0) {
    filters.minBedrooms = minBedrooms;
  }
  const zone = (searchParams.zona ?? searchParams.q ?? '').trim();
  if (zone) {
    filters.urbanization = zone;
  }
  return filters;
}

/**
 * Reduce el tamaño del payload SSR/RSC para el catálogo inicial: las tarjetas
 * no muestran la descripción completa ni videos/tours 360° ni más de 4 fotos.
 */
function toLightweightCatalogProperty(property: Property): Property {
  const photos = (property.media ?? [])
    .filter((item) => item.type === MediaType.PHOTO)
    .sort((a, b) => (a.isCover === b.isCover ? a.position - b.position : a.isCover ? -1 : 1))
    .slice(0, 4);

  return {
    ...property,
    description: null,
    media: photos,
  };
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams?: CatalogSearchParams;
}) {
  const [properties, settings] = await Promise.all([
    getServerPublishedProperties(),
    getServerBrokerSettings(),
  ]);

  const initialFilters = parseInitialFilters(searchParams);
  const initialSortBy =
    searchParams?.orden === 'price_asc' || searchParams?.orden === 'price_desc'
      ? searchParams.orden
      : 'newest';

  const lightweightProperties = properties.map(toLightweightCatalogProperty);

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
        initialProperties={lightweightProperties}
        initialSettings={settings}
        initialFilters={initialFilters}
        initialSortBy={initialSortBy}
      />
    </>
  );
}
