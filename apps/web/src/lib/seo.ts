import type { Metadata } from 'next';
import {
  ListingStatus,
  MediaType,
  OperationType,
  type BrokerSettings,
  type Property,
} from './api/types';
import { FALLBACK_PORTAL_NAME, FALLBACK_PORTAL_SLOGAN } from './branding';
import { getSiteUrl, resolvePublicMediaUrl } from './config';
import { buildPropertyPath } from './propertyUrl';
import {
  formatListingPrice,
  formatPropertyLocation,
  formatSurface,
  operationTypeLabel,
  PROPERTY_AMENITY_FIELDS,
  propertyTypeLabel,
  socialHref,
} from './format';

export const DEFAULT_OG_IMAGE_PATH = '/brand/og-image.jpg';
export const DEFAULT_OG_IMAGE_SQUARE_PATH = '/brand/og-image-square.jpg';
export const DEFAULT_OG_IMAGE_VERSION = '2';
export const DEFAULT_OG_IMAGE_WIDTH = 1200;
export const DEFAULT_OG_IMAGE_HEIGHT = 630;
export const DEFAULT_OG_IMAGE_SQUARE_SIZE = 600;

const DEFAULT_SEO_DESCRIPTION =
  'Compra, venta y alquiler de quintas, apartamentos, casas y locales en San Cristóbal, Táchira.';

const DEFAULT_SEO_KEYWORDS = [
  'comprar propiedades en Venezuela',
  'vender propiedades en Venezuela',
  'bienes raíces Venezuela',
  'bienes raíces San Cristóbal',
  'inmobiliaria Táchira',
  'inmobiliaria San Cristóbal',
  'quintas en venta San Cristóbal',
  'apartamentos en venta San Cristóbal',
  'townhouses en venta San Cristóbal',
  'casas en venta Táchira Venezuela',
  'alquiler de inmuebles San Cristóbal',
  'locales comerciales San Cristóbal',
  'avalúos inmobiliarios Táchira',
  'propiedades en los Andes Venezuela',
  'Liseth Valladares bienes raíces',
];

function trimText(value: string | null | undefined, maxLength: number): string {
  const cleaned = (value ?? '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  if (cleaned.length <= maxLength) return cleaned;
  const slice = cleaned.slice(0, maxLength - 1);
  const lastSpace = slice.lastIndexOf(' ');
  return `${(lastSpace > maxLength * 0.6 ? slice.slice(0, lastSpace) : slice).trimEnd()}…`;
}

export function resolveAdvisorShortName(settings: BrokerSettings | null): string | null {
  const raw = settings?.advisorName?.trim();
  if (!raw) return null;
  const parts = raw.split(/\s+/);
  if (parts.length >= 3) {
    // Ej. "Liseth Carolina Valladares Gutiérrez" -> "Liseth Valladares"
    return `${parts[0]} ${parts[2]}`;
  }
  return parts.slice(0, 2).join(' ');
}

export function resolveSiteName(settings: BrokerSettings | null): string {
  const configured = settings?.businessName?.trim();
  const isGenericDefault =
    !configured ||
    /^portal de captaciones$/i.test(configured) ||
    configured.toLowerCase() === FALLBACK_PORTAL_NAME.toLowerCase();
  if (!isGenericDefault && configured) {
    return configured;
  }
  const advisorShort = resolveAdvisorShortName(settings);
  if (advisorShort) {
    return `${advisorShort} · Bienes Raíces`;
  }
  return FALLBACK_PORTAL_NAME;
}

export function resolveSiteDescription(settings: BrokerSettings | null): string {
  const slogan = settings?.slogan?.trim().replace(/\.+$/, '');
  if (
    !slogan ||
    slogan === FALLBACK_PORTAL_SLOGAN ||
    /^captaciones\b/i.test(slogan)
  ) {
    return DEFAULT_SEO_DESCRIPTION;
  }
  return trimText(slogan, 140);
}

export function getDefaultOgImage(siteName: string) {
  const url = `${getSiteUrl()}${DEFAULT_OG_IMAGE_PATH}?v=${DEFAULT_OG_IMAGE_VERSION}`;
  return {
    url,
    secureUrl: url,
    width: DEFAULT_OG_IMAGE_WIDTH,
    height: DEFAULT_OG_IMAGE_HEIGHT,
    alt: `${siteName} — Inmuebles en San Cristóbal, Táchira`,
    type: 'image/jpeg',
  };
}

export function getDefaultOgSquareImage(siteName: string) {
  const url = `${getSiteUrl()}${DEFAULT_OG_IMAGE_SQUARE_PATH}?v=${DEFAULT_OG_IMAGE_VERSION}`;
  return {
    url,
    secureUrl: url,
    width: DEFAULT_OG_IMAGE_SQUARE_SIZE,
    height: DEFAULT_OG_IMAGE_SQUARE_SIZE,
    alt: `${siteName} — Inmuebles en San Cristóbal, Táchira`,
    type: 'image/jpeg',
  };
}

export function getDefaultOgImages(siteName: string) {
  return [getDefaultOgImage(siteName), getDefaultOgSquareImage(siteName)];
}

function isWhatsAppFriendlyImageUrl(url: string): boolean {
  // WhatsApp y clientes antiguos pueden fallar con SVG o WebP en og:image.
  return /\.(jpe?g|png)(?:[?#].*)?$/i.test(url);
}

function resolveCanonicalUrl(path: string): string {
  const siteUrl = getSiteUrl();
  if (!path || path === '/') return siteUrl;
  return `${siteUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

export function buildRootMetadata(settings: BrokerSettings | null): Metadata {
  const siteUrl = getSiteUrl();
  const siteName = resolveSiteName(settings);
  const advisorBrand = resolveAdvisorShortName(settings) ?? siteName;
  const homeTitle = `${advisorBrand} | Propiedades en Venta y Alquiler en San Cristóbal, Táchira`;
  const socialTitle = `${advisorBrand} | Bienes Raíces en San Cristóbal, Táchira`;
  const description = resolveSiteDescription(settings);
  const ogImage = getDefaultOgImage(siteName);
  const isProd = process.env.NODE_ENV === 'production';

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: homeTitle,
      template: `%s | ${advisorBrand}`,
    },
    description,
    keywords: DEFAULT_SEO_KEYWORDS,
    applicationName: siteName,
    authors: settings?.advisorName?.trim()
      ? [{ name: settings.advisorName.trim(), url: siteUrl }]
      : [{ name: siteName, url: siteUrl }],
    creator: settings?.advisorName?.trim() || siteName,
    publisher: siteName,
    category: 'real estate',
    alternates: {
      canonical: '/',
      languages: {
        'es-VE': siteUrl,
        'x-default': siteUrl,
      },
    },
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: '48x48' },
        { url: '/icon.svg', type: 'image/svg+xml' },
        { url: '/icons/lvg-192.png', sizes: '192x192', type: 'image/png' },
      ],
      apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
      shortcut: ['/favicon.ico'],
    },
    openGraph: {
      type: 'website',
      locale: 'es_VE',
      url: siteUrl,
      siteName,
      title: socialTitle,
      description,
      images: getDefaultOgImages(siteName),
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [
        {
          url: ogImage.url,
          alt: ogImage.alt,
        },
      ],
    },
    appleWebApp: {
      capable: true,
      title: siteName,
      statusBarStyle: 'black-translucent',
    },
    robots: isProd
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
          },
        }
      : { index: false, follow: false },
  };
}

export interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  settings?: BrokerSettings | null;
  imageUrl?: string | null;
  imageAlt?: string;
  noIndex?: boolean;
}

export function buildPageMetadata({
  title,
  description,
  path,
  settings = null,
  imageUrl,
  imageAlt,
  noIndex = false,
}: PageMetadataInput): Metadata {
  const siteName = resolveSiteName(settings);
  const canonical = resolveCanonicalUrl(path);
  const customImage =
    imageUrl && isWhatsAppFriendlyImageUrl(imageUrl)
      ? (() => {
          const resolved = resolvePublicMediaUrl(imageUrl);
          return {
            url: resolved,
            secureUrl: resolved,
            type: /\.png(?:[?#].*)?$/i.test(resolved) ? 'image/png' : 'image/jpeg',
            alt: imageAlt || `${title} — ${siteName}`,
          };
        })()
      : null;

  const images = customImage ? [customImage, ...getDefaultOgImages(siteName)] : getDefaultOgImages(siteName);
  const fullSocialTitle = `${title} | ${siteName}`;
  const cleanDescription = trimText(description, 160);

  return {
    title,
    description: cleanDescription,
    alternates: {
      canonical: path,
      languages: {
        'es-VE': canonical,
        'x-default': canonical,
      },
    },
    openGraph: {
      type: 'website',
      locale: 'es_VE',
      url: canonical,
      siteName,
      title: fullSocialTitle,
      description: cleanDescription,
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title: fullSocialTitle,
      description: cleanDescription,
      images: [images[0].url],
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}

function pickPropertyCoverUrl(property: Property): string | null {
  if (property.coverPhotoUrl?.trim()) {
    return property.coverPhotoUrl.trim();
  }
  const photos = (property.media ?? [])
    .filter((item) => item.type === MediaType.PHOTO)
    .sort((a, b) => a.position - b.position);
  const cover = photos.find((item) => item.isCover) ?? photos[0];
  return cover?.url?.trim() || null;
}

export function buildPropertyMetadata(
  property: Property,
  settings: BrokerSettings | null,
): Metadata {
  const siteName = resolveSiteName(settings);
  const typeLabel = propertyTypeLabel(property.type);
  const opLabel = operationTypeLabel(property.operationType);
  const heading = property.title?.trim() || `${typeLabel} en ${opLabel.toLowerCase()}`;
  const priceLabel = formatListingPrice(property.price, property.operationType);
  const location = formatPropertyLocation(property);

  const pageTitle = priceLabel !== '—' ? `${heading} · ${priceLabel}` : heading;
  const socialTitle = `${pageTitle} | ${siteName}`;

  const highlights: string[] = [`${opLabel} · ${typeLabel}`];
  if (location) highlights.push(location);
  if (property.surfaceM2) highlights.push(formatSurface(property.surfaceM2));
  if (property.bedrooms !== null && property.bedrooms > 0) {
    highlights.push(`${property.bedrooms} hab.`);
  }
  if (property.bathrooms !== null && property.bathrooms > 0) {
    highlights.push(`${property.bathrooms} ${property.bathrooms === 1 ? 'baño' : 'baños'}`);
  }
  if (property.parkingSpaces !== null && property.parkingSpaces > 0) {
    highlights.push(`${property.parkingSpaces} ${property.parkingSpaces === 1 ? 'puesto' : 'puestos'}`);
  }

  const summaryPrefix = highlights.join(' · ');
  const advisorBrand = resolveAdvisorShortName(settings) ?? siteName;
  const descriptionSource = property.description?.trim()
    ? `${summaryPrefix}. ${property.description.trim()}`
    : `${summaryPrefix}. Agenda tu visita con ${advisorBrand}.`;
  const description = trimText(descriptionSource, 165);

  const path = buildPropertyPath(property);
  const canonical = resolveCanonicalUrl(path);
  const defaultImage = getDefaultOgImage(siteName);
  const rawCover = pickPropertyCoverUrl(property);
  const publicCover = rawCover ? resolvePublicMediaUrl(rawCover) : null;

  const images =
    publicCover && isWhatsAppFriendlyImageUrl(publicCover)
      ? [
          {
            url: publicCover,
            secureUrl: publicCover,
            type: /\.png(?:[?#].*)?$/i.test(publicCover) ? 'image/png' : 'image/jpeg',
            alt: `${heading}${location ? ` en ${location}` : ''} — ${siteName}`,
          },
          defaultImage,
        ]
      : [defaultImage];

  const isPublished = property.listingStatus === ListingStatus.PUBLISHED;

  return {
    title: pageTitle,
    description,
    alternates: {
      canonical: path,
      languages: {
        'es-VE': canonical,
        'x-default': canonical,
      },
    },
    openGraph: {
      type: 'website',
      locale: 'es_VE',
      url: canonical,
      siteName,
      title: socialTitle,
      description,
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [images[0].url],
    },
    ...(!isPublished ? { robots: { index: false, follow: false } } : {}),
  };
}

export function buildOrganizationJsonLd(settings: BrokerSettings | null): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const siteName = resolveSiteName(settings);
  const description = resolveSiteDescription(settings);
  const sameAs = [
    settings?.instagram ? socialHref('instagram', settings.instagram) : null,
    settings?.facebook ? socialHref('facebook', settings.facebook) : null,
    settings?.tiktok ? socialHref('tiktok', settings.tiktok) : null,
  ].filter((value): value is string => Boolean(value));

  const logoUrl = settings?.logoUrl?.trim()
    ? resolvePublicMediaUrl(settings.logoUrl)
    : `${siteUrl}/icons/lvg-512.png`;
  const imageUrl = `${siteUrl}${DEFAULT_OG_IMAGE_PATH}`;

  const agentNode: Record<string, unknown> = {
    '@type': 'RealEstateAgent',
    '@id': `${siteUrl}/#organization`,
    name: siteName,
    url: siteUrl,
    description,
    logo: logoUrl,
    image: imageUrl,
    priceRange: '$$',
    address: {
      '@type': 'PostalAddress',
      streetAddress: settings?.officeAddress?.trim() || undefined,
      addressLocality: 'San Cristóbal',
      addressRegion: 'Táchira',
      postalCode: '5001',
      addressCountry: 'VE',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: settings?.mapCenterLat ? Number(settings.mapCenterLat) : 7.7497768,
      longitude: settings?.mapCenterLng ? Number(settings.mapCenterLng) : -72.2293373,
    },
    knowsAbout: [
      'Compra y venta de propiedades en Venezuela',
      'Bienes raíces en San Cristóbal, Táchira',
      'Quintas, apartamentos y townhouses en Táchira',
      'Avalúos y captaciones inmobiliarias en Venezuela',
    ],
    areaServed: [
      { '@type': 'City', name: 'San Cristóbal' },
      { '@type': 'City', name: 'Táriba' },
      { '@type': 'State', name: 'Táchira' },
      { '@type': 'Country', name: 'Venezuela' },
    ],
  };

  if (settings?.phone?.trim() || settings?.whatsapp?.trim()) {
    const tel = settings.phone?.trim() || `+${settings.whatsapp?.replace(/\D/g, '')}`;
    agentNode.telephone = tel;
    agentNode.contactPoint = {
      '@type': 'ContactPoint',
      telephone: tel,
      contactType: 'sales',
      areaServed: 'VE',
      availableLanguage: ['Spanish'],
    };
  }
  if (settings?.email?.trim()) {
    agentNode.email = settings.email.trim();
  }
  if (settings?.businessHours?.trim()) {
    agentNode.openingHours = settings.businessHours.trim();
  }
  if (sameAs.length > 0) {
    agentNode.sameAs = sameAs;
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      agentNode,
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: siteUrl,
        name: siteName,
        description,
        inLanguage: 'es-VE',
        publisher: { '@id': `${siteUrl}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${siteUrl}/?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };
}

function schemaTypeForProperty(type: Property['type']): string {
  switch (type) {
    case 'apartment':
    case 'penthouse':
    case 'studio':
      return 'Apartment';
    case 'house':
    case 'quinta':
    case 'townhouse':
      return 'SingleFamilyResidence';
    default:
      return 'Place';
  }
}

export function buildPropertyJsonLd(
  property: Property,
  settings: BrokerSettings | null,
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const siteName = resolveSiteName(settings);
  const typeLabel = propertyTypeLabel(property.type);
  const heading = property.title?.trim() || typeLabel;
  const pageUrl = `${siteUrl}${buildPropertyPath(property)}`;
  const numericPrice = Number(property.price);

  const photoUrls = (property.media ?? [])
    .filter((item) => item.type === MediaType.PHOTO)
    .sort((a, b) => (a.isCover === b.isCover ? a.position - b.position : a.isCover ? -1 : 1))
    .slice(0, 6)
    .map((item) => resolvePublicMediaUrl(item.url));

  if (photoUrls.length === 0 && property.coverPhotoUrl) {
    photoUrls.push(resolvePublicMediaUrl(property.coverPhotoUrl));
  }
  if (photoUrls.length === 0) {
    photoUrls.push(`${siteUrl}${DEFAULT_OG_IMAGE_PATH}`);
  }

  const amenityFeatures: Array<{ '@type': string; name: string; value: boolean }> = [];
  for (const { key, label } of PROPERTY_AMENITY_FIELDS) {
    if (property[key] === true) {
      amenityFeatures.push({
        '@type': 'LocationFeatureSpecification',
        name: label,
        value: true,
      });
    }
  }
  if (property.hasElevator === true) {
    amenityFeatures.push({
      '@type': 'LocationFeatureSpecification',
      name: 'Ascensor',
      value: true,
    });
  }

  const residence: Record<string, unknown> = {
    '@type': schemaTypeForProperty(property.type),
    name: heading,
    description: property.description?.trim() || undefined,
    image: photoUrls,
    address: {
      '@type': 'PostalAddress',
      streetAddress: property.address?.trim() || property.urbanization?.trim() || undefined,
      addressLocality: property.municipality?.trim() || property.city?.trim() || 'San Cristóbal',
      addressRegion: property.state?.trim() || 'Táchira',
      postalCode: property.postalCode?.trim() || '5001',
      addressCountry: 'VE',
    },
    ...(amenityFeatures.length > 0 ? { amenityFeature: amenityFeatures } : {}),
  };

  if (property.latitude && property.longitude) {
    const lat = Number(property.latitude);
    const lng = Number(property.longitude);
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      residence.geo = {
        '@type': 'GeoCoordinates',
        latitude: lat,
        longitude: lng,
      };
    }
  }

  if (property.surfaceM2 && !Number.isNaN(Number(property.surfaceM2))) {
    residence.floorSize = {
      '@type': 'QuantitativeValue',
      value: Number(property.surfaceM2),
      unitCode: 'MTK',
    };
  }
  if (property.bedrooms !== null) {
    residence.numberOfBedrooms = property.bedrooms;
  }
  if (property.bathrooms !== null) {
    residence.numberOfBathroomsTotal = property.bathrooms;
  }

  const listingNode: Record<string, unknown> = {
    '@type': 'RealEstateListing',
    '@id': `${pageUrl}#listing`,
    url: pageUrl,
    name: heading,
    description: trimText(property.description, 260) || undefined,
    datePosted: property.createdAt,
    dateModified: property.updatedAt,
    image: photoUrls,
    mainEntity: residence,
    broker: { '@id': `${siteUrl}/#organization`, '@type': 'RealEstateAgent', name: siteName },
  };

  if (!Number.isNaN(numericPrice) && numericPrice > 0) {
    listingNode.offers = {
      '@type': 'Offer',
      url: pageUrl,
      price: numericPrice,
      priceCurrency: 'USD',
      availability:
        property.listingStatus === ListingStatus.PUBLISHED
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      businessFunction:
        property.operationType === OperationType.RENT
          ? 'http://purl.org/goodrelations/v1#LeaseOut'
          : 'http://purl.org/goodrelations/v1#Sell',
    };
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      listingNode,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Catálogo',
            item: siteUrl,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: heading,
            item: pageUrl,
          },
        ],
      },
    ],
  };
}

/** Construye CollectionPage + ItemList para la Home y landings de categorías. */
export function buildCollectionJsonLd({
  name,
  description,
  path,
  properties,
}: {
  name: string;
  description: string;
  path: string;
  properties: Property[];
}): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const pageUrl = resolveCanonicalUrl(path);
  const items = properties.slice(0, 24).map((property, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    url: `${siteUrl}${buildPropertyPath(property)}`,
    name: property.title?.trim() || propertyTypeLabel(property.type),
  }));

  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'CollectionPage',
      '@id': `${pageUrl}#collection`,
      url: pageUrl,
      name,
      description,
      inLanguage: 'es-VE',
      isPartOf: { '@id': `${siteUrl}/#website` },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: properties.length,
        itemListElement: items,
      },
    },
  ];

  if (path && path !== '/') {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: siteUrl },
        { '@type': 'ListItem', position: 2, name, item: pageUrl },
      ],
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

/** Construye FAQPage JSON-LD para rich snippets en resultados de Google. */
export function buildFaqJsonLd(
  faqs: Array<{ question: string; answer: string }>,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

/** Serializa JSON-LD escapando `<` para evitar cierre prematuro de `<script>`. */
export function safeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
