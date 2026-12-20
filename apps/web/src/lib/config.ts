/**
 * Acceso centralizado a la configuracion publica del frontend (variables
 * `NEXT_PUBLIC_*`, ver apps/web/.env.example). `NEXT_PUBLIC_*` se referencia
 * de forma directa y estatica (no via indexado dinamico) para que Next.js
 * pueda inlinearla en el bundle del cliente en build time.
 */

const DEFAULT_API_BASE_URL = 'http://localhost:3001/api/v1';
const DEFAULT_SITE_URL = 'https://www.lisethvalladares.com';

function normalizeOrigin(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * URL pública canónica del portal (para `metadataBase`, Open Graph, canonical,
 * sitemap y JSON-LD). Nunca devuelve hosts internos de Docker ni localhost en
 * producción.
 */
export function getSiteUrl(): string {
  const explicit =
    normalizeOrigin(process.env.SITE_URL) ?? normalizeOrigin(process.env.NEXT_PUBLIC_SITE_URL);
  if (explicit) {
    return explicit;
  }

  const fromApi = normalizeOrigin(process.env.NEXT_PUBLIC_API_BASE_URL);
  if (fromApi && !/\/\/(localhost|127\.0\.0\.1|api)(:\d+)?$/i.test(fromApi)) {
    return fromApi;
  }

  return DEFAULT_SITE_URL;
}

/**
 * Convierte cualquier ruta de imagen o asset a una URL pública absoluta
 * apta para crawlers sociales (WhatsApp, Facebook, X, Google). A diferencia de
 * `resolveMediaUrl`, nunca antepone `INTERNAL_API_BASE_URL` (`http://api:3001`).
 */
export function resolvePublicMediaUrl(url: string): string {
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (/^(localhost|127\.0\.0\.1|api)$/i.test(parsed.hostname)) {
        return `${getSiteUrl()}${parsed.pathname}${parsed.search}`;
      }
      return trimmed;
    } catch {
      return `${getSiteUrl()}/${trimmed.replace(/^\/+/, '')}`;
    }
  }
  return `${getSiteUrl()}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
}

export function getApiBaseUrl(): string {
  if (typeof window === 'undefined') {
    const internal = process.env.INTERNAL_API_BASE_URL;
    if (internal && internal.length > 0) {
      return internal.replace(/\/$/, '');
    }
  }
  const value = process.env.NEXT_PUBLIC_API_BASE_URL;
  const resolved = value && value.length > 0 ? value.replace(/\/$/, '') : DEFAULT_API_BASE_URL;
  // En el servidor de Next, una ruta relativa (`/api/v1`) no llega a Nest.
  if (typeof window === 'undefined' && resolved.startsWith('/')) {
    return DEFAULT_API_BASE_URL;
  }
  return resolved;
}

/**
 * design.md - Decision 4: los medios (fotos/videos) se sirven como estaticos
 * bajo `/media/properties` en la raiz del servidor de la API (NO bajo
 * `/api/v1`, ver apps/api/src/app.module.ts - ServeStaticModule). `property.
 * coverPhotoUrl` / `propertyMedia.url` llegan como rutas relativas a esa
 * raiz (p. ej. "/media/properties/<id>/<archivo>"), por lo que hace falta el
 * origen del servidor de la API sin el sufijo "/api/v1" para construir una
 * URL completa que el navegador pueda cargar.
 */
export function getMediaBaseUrl(): string {
  return getApiBaseUrl().replace(/\/api\/v1$/, '');
}

export function resolveMediaUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) {
    return url;
  }
  return `${getMediaBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`;
}

/** Anchos historicos de variantes (se mantiene el tipo por compatibilidad). */
export type ImageWidth = 320 | 640 | 1080 | 1600;

/**
 * Devuelve la URL de la foto en su calidad original (JPG/PNG estandar ya
 * optimizado al subir), evitando las variantes WebP recomprimidas que
 * degradaban la nitidez en catalogo y galeria.
 */
export function resolveImageUrl(url: string, _width: ImageWidth): string {
  return resolveMediaUrl(url);
}

/**
 * Desactiva el `srcset` de variantes WebP de baja calidad para servir siempre
 * la foto nitida original desde R2/CDN.
 */
export function imageSrcSet(_url: string, _widths: ImageWidth[]): string | undefined {
  return undefined;
}

export function getGoogleMapsApiKey(): string {
  return process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_API_KEY ?? '';
}
