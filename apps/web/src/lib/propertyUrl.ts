import type { Property } from './api/types';
import {
  formatListingPrice,
  formatPropertyLocation,
  formatSurface,
  operationTypeLabel,
  PROPERTY_AMENITY_FIELDS,
  propertyTypeLabel,
} from './format';

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Construye una URL legible para SEO y WhatsApp:
 * `/propiedad/quinta-barrio-obrero-san-cristobal-b8492d6d`.
 * El sufijo de 8 caracteres hexadecimales del UUID identifica la ficha sin
 * colisiones y sin requerir columna de slug en BD.
 */
export function buildPropertyPath(
  property: Pick<
    Property,
    'id' | 'title' | 'type' | 'urbanization' | 'municipality' | 'city'
  >,
): string {
  const shortId = property.id.replace(/[^0-9a-f]/gi, '').slice(0, 8).toLowerCase();
  const baseText = [
    property.title?.trim() || propertyTypeLabel(property.type),
    property.urbanization?.trim(),
    property.municipality?.trim() || property.city?.trim(),
  ]
    .filter(Boolean)
    .join(' ');
  const slug = slugify(baseText).slice(0, 64).replace(/-+$/, '');
  return slug ? `/propiedad/${slug}-${shortId}` : `/properties/${property.id}`;
}

/**
 * Enlace ultra-corto para Estados de WhatsApp, Stickers de Instagram y flyers:
 * `/p/b8492d6d`. Sirve directamente la ficha y su tarjeta Open Graph (foto y
 * precio) con canonical apuntando a `/propiedad/...`.
 */
export function buildPropertyShortPath(property: Pick<Property, 'id'>): string {
  const shortId = property.id.replace(/[^0-9a-f]/gi, '').slice(0, 8).toLowerCase();
  return shortId.length === 8 ? `/p/${shortId}` : `/properties/${property.id}`;
}

/** Extrae el identificador corto (8 hex) o UUID completo al final del slug. */
export function extractPropertyShortId(slug: string): string | null {
  const trimmed = slug.trim().toLowerCase();
  const uuidMatch = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.exec(trimmed);
  if (uuidMatch) return uuidMatch[1];
  const shortMatch = /(?:^|-)([0-9a-f]{8})$/i.exec(trimmed);
  if (shortMatch) return shortMatch[1];
  return null;
}

/** Texto corto y listo para pegar junto al Estado de WhatsApp o Story de Instagram. */
export function buildPropertyShareCaption(property: Property, fullUrl: string): string {
  const op = operationTypeLabel(property.operationType);
  const type = propertyTypeLabel(property.type);
  const title = property.title?.trim() || `${type} en ${op.toLowerCase()}`;
  const price = formatListingPrice(property.price, property.operationType);
  const location = formatPropertyLocation(property);

  const specs = [
    property.surfaceM2 ? formatSurface(property.surfaceM2) : null,
    property.bedrooms !== null && property.bedrooms > 0 ? `${property.bedrooms} hab.` : null,
    property.bathrooms !== null && property.bathrooms > 0 ? `${property.bathrooms} baños` : null,
    property.parkingSpaces !== null && property.parkingSpaces > 0
      ? `${property.parkingSpaces} puestos`
      : null,
  ].filter(Boolean);

  return [
    `${op.toUpperCase()} · ${title}`,
    price !== '—' ? `Precio: ${price}` : null,
    location ? `Ubicación: ${location}` : null,
    specs.length > 0 ? specs.join(' · ') : null,
    '',
    `Ver fotos y detalles: ${fullUrl}`,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');
}

/** Copy optimizado para post de Instagram / Facebook con beneficios y hashtags locales. */
export function buildInstagramCaption(
  property: Property,
  fullUrl: string,
  hidePrice = false,
): string {
  const op = operationTypeLabel(property.operationType);
  const type = propertyTypeLabel(property.type);
  const title = property.title?.trim() || `${type} en ${op.toLowerCase()}`;
  const price = formatListingPrice(property.price, property.operationType);
  const location = formatPropertyLocation(property) || 'San Cristóbal, Táchira';

  const specs = [
    property.surfaceM2 ? `📐 ${formatSurface(property.surfaceM2)}` : null,
    property.bedrooms !== null && property.bedrooms > 0 ? `🛏️ ${property.bedrooms} habitaciones` : null,
    property.bathrooms !== null && property.bathrooms > 0 ? `🛁 ${property.bathrooms} baños` : null,
    property.parkingSpaces !== null && property.parkingSpaces > 0
      ? `🚗 ${property.parkingSpaces} puestos de estacionamiento`
      : null,
  ].filter(Boolean);

  const amenities = PROPERTY_AMENITY_FIELDS.filter(({ key }) => property[key] === true)
    .slice(0, 4)
    .map(({ label }) => `✓ ${label}`);

  return [
    `✨ EN ${op.toUpperCase()} · ${title}`,
    `📍 ${location}`,
    !hidePrice && price !== '—' ? `💰 ${price}` : '💬 Comenta "INFO" y te enviamos precio y video por privado.',
    '',
    ...specs,
    ...(amenities.length > 0 ? ['', ...amenities] : []),
    '',
    `📲 Escríbenos por WhatsApp o mira todas las fotos aquí:`,
    fullUrl,
    '',
    '#SanCristobal #Tachira #BienesRaicesVenezuela #InmobiliariaTachira #PropiedadesEnVenta #LisethValladares',
  ]
    .filter((line): line is string => line !== null)
    .join('\n');
}

/** Gancho de intriga para primera historia en Estados de WhatsApp (revelación progresiva). */
export function buildTeaserCaption(property: Property): string {
  const type = propertyTypeLabel(property.type).toLowerCase();
  const zone =
    property.urbanization?.trim() ||
    property.municipality?.trim() ||
    property.city?.trim() ||
    'San Cristóbal';
  return `👀 Nuevo ingreso exclusivo en ${zone}. ¿Te imaginas vivir en esta ${type}? Responde "INFO" a este estado y te envío el video completo y el precio antes de publicarlo.`;
}
