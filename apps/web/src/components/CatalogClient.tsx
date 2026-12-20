'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { listProperties } from '../lib/api/properties';
import { searchByCommute, type PropertyWithCommute } from '../lib/api/commuteSearch';
import { getBrokerSettings } from '../lib/api/brokerSettings';
import type { AreaVertex, BrokerSettings, Property, PropertyFilters } from '../lib/api/types';
import { ApiError } from '../lib/api/client';
import { PropertyFiltersBar } from './PropertyFiltersBar';
import { PropertyCard } from './PropertyCard';
import { ListingMap } from './ListingMap';
import { CommuteSearchControl, type CommuteSearchValue } from './CommuteSearchControl';
import { SaveSearchAlertForm } from './SaveSearchAlertForm';
import { SAN_CRISTOBAL_CENTER, SAN_CRISTOBAL_ZOOM } from '../lib/geo';
import { resolveImageUrl } from '../lib/config';
import { HOME_FAQS, SEO_LANDINGS } from '../lib/seoLandings';

function isPropertyWithCommute(property: Property): property is PropertyWithCommute {
  return typeof (property as Partial<PropertyWithCommute>).commuteDurationSeconds === 'number';
}

type MobileCatalogView = 'map' | 'list';

interface CatalogClientProps {
  initialProperties: Property[];
  initialSettings: BrokerSettings | null;
  initialQuery?: string;
  initialFilters?: PropertyFilters;
  initialSortBy?: 'newest' | 'price_asc' | 'price_desc';
}

export function CatalogClient({
  initialProperties,
  initialSettings,
  initialQuery = '',
  initialFilters,
  initialSortBy = 'newest',
}: CatalogClientProps) {
  const [filters, setFilters] = useState<PropertyFilters>(() => {
    if (initialFilters && Object.keys(initialFilters).length > 0) {
      return initialFilters;
    }
    return initialQuery.trim() ? { urbanization: initialQuery.trim() } : {};
  });
  const [properties, setProperties] = useState<Property[]>(initialProperties);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [settings, setSettings] = useState<BrokerSettings | null>(initialSettings);

  const [commuteSearch, setCommuteSearch] = useState<CommuteSearchValue | null>(null);
  const [commuteError, setCommuteError] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<MobileCatalogView>('list');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc'>(initialSortBy);
  const [searchCopied, setSearchCopied] = useState(false);
  const skippedInitialFetchRef = useRef(false);

  useEffect(() => {
    if (initialSettings) return;
    let cancelled = false;
    getBrokerSettings()
      .then((data) => {
        if (!cancelled) setSettings(data);
      })
      .catch(() => {
        if (!cancelled) setSettings(null);
      });
    return () => {
      cancelled = true;
    };
  }, [initialSettings]);

  useEffect(() => {
    // Si ya vinieron datos SSR sin filtros activos, evitamos doble peticion inicial.
    const hasNoCustomState =
      !commuteSearch &&
      sortBy === 'newest' &&
      reloadKey === 0 &&
      Object.keys(filters).length === 0;
    if (!skippedInitialFetchRef.current && hasNoCustomState && initialProperties.length > 0) {
      skippedInitialFetchRef.current = true;
      return;
    }
    skippedInitialFetchRef.current = true;

    let cancelled = false;
    setIsLoading(true);
    setError(null);
    setCommuteError(null);

    const request = commuteSearch
      ? searchByCommute({
          destinationAddress: commuteSearch.destinationAddress,
          transportMode: commuteSearch.transportMode,
          maxDurationMinutes: commuteSearch.maxDurationMinutes,
          type: filters.type,
          operationType: filters.operationType,
          minPrice: filters.minPrice,
          maxPrice: filters.maxPrice,
          hasElevator: filters.hasElevator,
          groundFloor: filters.groundFloor,
          needsRenovation: filters.needsRenovation,
        }).then((result) => {
          if (result.available) {
            return result.properties;
          }
          setCommuteError(
            'La búsqueda por trayecto no está disponible temporalmente. Puedes seguir usando el resto de filtros del catálogo.',
          );
          return [];
        })
      : listProperties({ ...filters, sortBy });

    request
      .then((data) => {
        if (!cancelled) setProperties(data);
      })
      .catch((err) => {
        if (!cancelled) {
          if (commuteSearch && err instanceof ApiError && err.status === 400) {
            setCommuteError(err.message);
            setProperties([]);
          } else {
            setError(err instanceof ApiError ? err.message : 'No se pudo cargar el listado de propiedades.');
          }
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [filters, commuteSearch, reloadKey, sortBy, initialProperties.length]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (filters.operationType) params.set('operacion', filters.operationType);
    if (filters.type) params.set('tipo', filters.type);
    if (filters.minPrice !== undefined) params.set('min', String(filters.minPrice));
    if (filters.maxPrice !== undefined) params.set('max', String(filters.maxPrice));
    if (filters.minBedrooms !== undefined) params.set('hab', String(filters.minBedrooms));
    if (filters.urbanization?.trim()) params.set('zona', filters.urbanization.trim());
    if (sortBy !== 'newest') params.set('orden', sortBy);
    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  }, [filters, sortBy]);

  function handleAreaChange(area: AreaVertex[] | undefined) {
    setFilters((prev) => ({ ...prev, area }));
  }

  const hasActiveFilters = Boolean(
    filters.operationType ||
      filters.type ||
      filters.minPrice !== undefined ||
      filters.maxPrice !== undefined ||
      filters.minBedrooms !== undefined ||
      filters.urbanization?.trim() ||
      sortBy !== 'newest',
  );

  async function handleCopySearchLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setSearchCopied(true);
      window.setTimeout(() => setSearchCopied(false), 2000);
    } catch {
      // Ignorado si el navegador bloquea el portapapeles.
    }
  }

  const mapCenter =
    settings?.mapCenterLat && settings?.mapCenterLng
      ? { lat: Number(settings.mapCenterLat), lng: Number(settings.mapCenterLng) }
      : SAN_CRISTOBAL_CENTER;
  const mapZoom = settings?.mapZoom ?? SAN_CRISTOBAL_ZOOM;
  const listIsActive = commuteSearch || mobileView === 'list';
  const mapIsActive = !commuteSearch && mobileView === 'map';
  const resultLabel = isLoading
    ? 'Buscando propiedades…'
    : `${properties.length} ${properties.length === 1 ? 'propiedad' : 'propiedades'} disponibles en Táchira`;
  const heroPhoto =
    properties.find((item) => item.type === 'quinta' && item.coverPhotoUrl)?.coverPhotoUrl ??
    properties.find((item) => item.coverPhotoUrl)?.coverPhotoUrl;

  return (
    <div className="catalog-page">
      <section
        className="catalog-hero"
        style={
          heroPhoto
            ? {
                backgroundImage: `linear-gradient(180deg, rgba(12, 18, 16, 0.28) 0%, rgba(12, 18, 16, 0.82) 100%), url("${resolveImageUrl(heroPhoto, 1600)}")`,
              }
            : undefined
        }
      >
        <div className="catalog-hero-inner">
          <p className="eyebrow">San Cristóbal · Táchira · Venezuela</p>
          <h1>Compra, venta y alquiler de propiedades en San Cristóbal, Táchira</h1>
          <p className="hero-lead">
            {settings?.slogan?.trim() ||
              'Quintas, apartamentos, townhouses y locales en Venezuela con fotos reales, ubicación en mapa y atención directa por WhatsApp.'}
          </p>
          <PropertyFiltersBar filters={filters} onChange={setFilters} />
          <ul className="trust-strip">
            <li>Fotos y videos reales verificados</li>
            <li>Asesoría para comprar o vender en Venezuela</li>
            <li>Respuesta directa por WhatsApp</li>
          </ul>
        </div>
      </section>

      <main className="page catalog-results">
        <div className="catalog-toolbar">
          <div>
            <p className="eyebrow">Catálogo actualizado</p>
            <h2>{resultLabel}</h2>
          </div>
          <div className="catalog-toolbar-actions">
            {hasActiveFilters && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleCopySearchLink}
              >
                {searchCopied ? 'Enlace copiado' : 'Compartir búsqueda'}
              </button>
            )}
            <label className="sort-field">
              <span>Ordenar</span>
              <select
                value={sortBy}
                onChange={(event) =>
                  setSortBy(event.target.value as 'newest' | 'price_asc' | 'price_desc')
                }
              >
                <option value="newest">Más recientes</option>
                <option value="price_asc">Menor precio</option>
                <option value="price_desc">Mayor precio</option>
              </select>
            </label>
            <div className="catalog-view-toggle" role="group" aria-label="Vista del catálogo">
              <div className="catalog-view-toggle-row">
                <button
                  type="button"
                  className={mobileView === 'list' ? 'btn' : 'btn btn-secondary'}
                  onClick={() => setMobileView('list')}
                >
                  Lista
                </button>
                <button
                  type="button"
                  className={mobileView === 'map' ? 'btn' : 'btn btn-secondary'}
                  onClick={() => setMobileView('map')}
                >
                  Mapa
                </button>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="alert alert-error">
            {error}{' '}
            <button type="button" className="btn" onClick={() => setReloadKey((key) => key + 1)}>
              Reintentar
            </button>
          </div>
        )}

        {!error && !commuteSearch && (
          <div className={`catalog-map-pane ${mapIsActive ? 'is-active' : ''}`}>
            <ListingMap
              properties={properties}
              area={filters.area}
              onAreaChange={handleAreaChange}
              defaultCenter={
                Number.isNaN(mapCenter.lat) || Number.isNaN(mapCenter.lng)
                  ? SAN_CRISTOBAL_CENTER
                  : mapCenter
              }
              defaultZoom={mapZoom}
            />
          </div>
        )}

        <div className={`catalog-list-pane ${listIsActive ? 'is-active' : ''}`}>
          {isLoading ? (
            <p className="spinner-text">Cargando propiedades…</p>
          ) : properties.length === 0 ? (
            <div className="empty-state">No hay propiedades que coincidan con los filtros seleccionados.</div>
          ) : (
            <div className="property-grid">
              {properties.map((property) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  commuteDurationMinutes={
                    isPropertyWithCommute(property)
                      ? Math.round(property.commuteDurationSeconds / 60)
                      : undefined
                  }
                />
              ))}
            </div>
          )}
        </div>

        <details className="catalog-tools">
          <summary>Alertas y búsqueda por trayecto</summary>
          <SaveSearchAlertForm filters={filters} />
          <CommuteSearchControl
            active={commuteSearch}
            onSearch={setCommuteSearch}
            onClear={() => setCommuteSearch(null)}
            isLoading={Boolean(commuteSearch) && isLoading}
            error={commuteError}
          />
        </details>

        <section className="seo-directory" aria-labelledby="seo-directory-heading">
          <p className="eyebrow">Búsquedas frecuentes en Venezuela</p>
          <h2 id="seo-directory-heading">Explora propiedades por categoría</h2>
          <p className="seo-directory-lead">
            Encuentra inmuebles verificados en San Cristóbal, Táriba y todo el estado Táchira, o
            publica tu propiedad para venderla con acompañamiento profesional.
          </p>
          <div className="seo-category-grid">
            {SEO_LANDINGS.map((landing) => (
              <Link
                key={landing.slug}
                href={`/inmuebles/${landing.slug}`}
                className="seo-category-pill"
              >
                {landing.shortLabel}
              </Link>
            ))}
            <Link href="/captacion" className="seo-category-pill seo-category-pill-accent">
              Vender mi propiedad
            </Link>
            <Link href="/valuation" className="seo-category-pill seo-category-pill-accent">
              Solicitar avalúo
            </Link>
          </div>
        </section>

        <section className="seo-faq" aria-labelledby="seo-faq-heading">
          <p className="eyebrow">Guía para compradores y propietarios</p>
          <h2 id="seo-faq-heading">Preguntas frecuentes sobre bienes raíces en Táchira y Venezuela</h2>
          <div className="seo-faq-list">
            {HOME_FAQS.map((faq) => (
              <details key={faq.question} className="seo-faq-item">
                <summary>{faq.question}</summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
