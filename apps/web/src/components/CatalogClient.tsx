'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { listProperties } from '../lib/api/properties';
import { searchByCommute, type PropertyWithCommute } from '../lib/api/commuteSearch';
import { getBrokerSettings } from '../lib/api/brokerSettings';
import {
  OperationType,
  PropertyType,
  type AreaVertex,
  type BrokerSettings,
  type Property,
  type PropertyFilters,
} from '../lib/api/types';
import { ApiError } from '../lib/api/client';
import { PropertyFiltersBar } from './PropertyFiltersBar';
import { PropertyCard } from './PropertyCard';
import { ListingMap } from './ListingMap';
import { CommuteSearchControl, type CommuteSearchValue } from './CommuteSearchControl';
import { SaveSearchAlertForm } from './SaveSearchAlertForm';
import { SAN_CRISTOBAL_CENTER, SAN_CRISTOBAL_ZOOM } from '../lib/geo';
import { resolveImageUrl } from '../lib/config';
import { HOME_FAQS, SEO_LANDINGS } from '../lib/seoLandings';
import { DEFAULT_TESTIMONIALS, parseTestimonials } from '../lib/testimonials';
import { useAppUi } from './AppUiProvider';
import {
  IconArrowRight,
  IconBell,
  IconBolt,
  IconBuilding,
  IconCheck,
  IconGrid,
  IconMap,
  IconRoute,
  IconShare,
  IconShield,
  IconSpark,
  IconSplit,
  IconWater,
} from './Icons';

function isPropertyWithCommute(property: Property): property is PropertyWithCommute {
  return typeof (property as Partial<PropertyWithCommute>).commuteDurationSeconds === 'number';
}

type CatalogViewMode = 'list' | 'split' | 'map';
type QuickAmenityKey = 'power' | 'water' | 'pool' | 'security';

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
  const { showToast } = useAppUi();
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
  const [viewMode, setViewMode] = useState<CatalogViewMode>('list');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc'>(initialSortBy);
  const [quickAmenity, setQuickAmenity] = useState<QuickAmenityKey | null>(null);
  const [hoveredPropertyId, setHoveredPropertyId] = useState<string | null>(null);
  const skippedInitialFetchRef = useRef(false);
  const resultsRef = useRef<HTMLElement>(null);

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
            setError(
              err instanceof ApiError
                ? err.message
                : 'No se pudo cargar el listado de propiedades.',
            );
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

  const displayedProperties = useMemo(() => {
    if (!quickAmenity) return properties;
    return properties.filter((item) => {
      if (quickAmenity === 'power') return item.hasPowerPlant === true;
      if (quickAmenity === 'water') return item.hasCistern === true || item.hasWaterWell === true;
      if (quickAmenity === 'pool') return item.hasPool === true;
      if (quickAmenity === 'security')
        return item.hasSecurity === true || item.isGatedCommunity === true;
      return true;
    });
  }, [properties, quickAmenity]);

  const categoryCounts = useMemo(() => {
    const source = initialProperties.length > 0 ? initialProperties : properties;
    return {
      quintas: source.filter(
        (p) => p.type === PropertyType.QUINTA || p.type === PropertyType.HOUSE,
      ).length,
      apartamentos: source.filter(
        (p) => p.type === PropertyType.APARTMENT || p.type === PropertyType.PENTHOUSE,
      ).length,
      townhouses: source.filter((p) => p.type === PropertyType.TOWNHOUSE).length,
      alquiler: source.filter((p) => p.operationType === OperationType.RENT).length,
    };
  }, [initialProperties, properties]);

  const hasActiveFilters = Boolean(
    filters.operationType ||
      filters.type ||
      filters.minPrice !== undefined ||
      filters.maxPrice !== undefined ||
      filters.minBedrooms !== undefined ||
      filters.urbanization?.trim() ||
      quickAmenity ||
      sortBy !== 'newest',
  );

  async function handleCopySearchLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Enlace de búsqueda copiado al portapapeles.');
    } catch {
      showToast('No se pudo copiar el enlace.', 'error');
    }
  }

  const mapCenter =
    settings?.mapCenterLat && settings?.mapCenterLng
      ? { lat: Number(settings.mapCenterLat), lng: Number(settings.mapCenterLng) }
      : SAN_CRISTOBAL_CENTER;
  const mapZoom = settings?.mapZoom ?? SAN_CRISTOBAL_ZOOM;
  const effectiveView: CatalogViewMode = commuteSearch ? 'list' : viewMode;

  const resultLabel = isLoading
    ? 'Buscando propiedades…'
    : `${displayedProperties.length} ${displayedProperties.length === 1 ? 'propiedad disponible' : 'propiedades disponibles'}`;

  const heroPhoto =
    initialProperties.find((item) => item.type === PropertyType.QUINTA && item.coverPhotoUrl)
      ?.coverPhotoUrl ??
    initialProperties.find((item) => item.coverPhotoUrl)?.coverPhotoUrl ??
    properties.find((item) => item.coverPhotoUrl)?.coverPhotoUrl;

  const parsedQuotes = parseTestimonials(settings?.testimonials);
  const quotes = parsedQuotes.length > 0 ? parsedQuotes : DEFAULT_TESTIMONIALS;

  function scrollToCatalog() {
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="catalog-page">
      <section className="catalog-hero">
        <div
          className="catalog-hero-bg"
          style={{
            backgroundImage: heroPhoto
              ? `url("${resolveImageUrl(heroPhoto, 1600)}")`
              : 'url("/brand/hero.png")',
          }}
        />
        <div className="catalog-hero-inner">
          <p className="eyebrow">San Cristóbal · Táchira · Venezuela</p>
          <h1>
            Encuentra tu <em>próximo hogar</em> en San Cristóbal
          </h1>
          <p className="hero-lead">
            {settings?.slogan?.trim() ||
              'Quintas, apartamentos, townhouses y locales verificados con fotos y videos reales, ubicación exacta y atención directa.'}
          </p>
          <PropertyFiltersBar
            filters={filters}
            onChange={setFilters}
            onSearchAction={scrollToCatalog}
          />
          <ul className="trust-strip">
            <li>
              <IconCheck size={15} />
              Fotos y videos reales verificados
            </li>
            <li>
              <IconShield size={15} />
              Acompañamiento comercial y legal en USD
            </li>
            <li>
              <IconSpark size={15} />
              Respuesta directa por WhatsApp
            </li>
          </ul>
        </div>
      </section>

      <main className="page catalog-results" ref={resultsRef}>
        {/* Chips de filtro rápido con el pulgar */}
        <div className="quick-filters-bar" role="region" aria-label="Filtros rápidos">
          <button
            type="button"
            className={`quick-chip${!filters.type && !filters.operationType && !quickAmenity ? ' is-active' : ''}`}
            onClick={() => {
              setFilters((prev) => ({ ...prev, type: undefined, operationType: undefined }));
              setQuickAmenity(null);
            }}
          >
            Todas
          </button>
          <button
            type="button"
            className={`quick-chip${filters.type === PropertyType.QUINTA ? ' is-active' : ''}`}
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                type: prev.type === PropertyType.QUINTA ? undefined : PropertyType.QUINTA,
              }))
            }
          >
            Quintas
          </button>
          <button
            type="button"
            className={`quick-chip${filters.type === PropertyType.APARTMENT ? ' is-active' : ''}`}
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                type: prev.type === PropertyType.APARTMENT ? undefined : PropertyType.APARTMENT,
              }))
            }
          >
            Apartamentos
          </button>
          <button
            type="button"
            className={`quick-chip${filters.type === PropertyType.TOWNHOUSE ? ' is-active' : ''}`}
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                type: prev.type === PropertyType.TOWNHOUSE ? undefined : PropertyType.TOWNHOUSE,
              }))
            }
          >
            Townhouses
          </button>
          <button
            type="button"
            className={`quick-chip${filters.operationType === OperationType.RENT ? ' is-active' : ''}`}
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                operationType:
                  prev.operationType === OperationType.RENT ? undefined : OperationType.RENT,
              }))
            }
          >
            Alquiler
          </button>
          <button
            type="button"
            className={`quick-chip${quickAmenity === 'power' ? ' is-active' : ''}`}
            onClick={() => setQuickAmenity((cur) => (cur === 'power' ? null : 'power'))}
          >
            <IconBolt size={14} />
            Planta eléctrica
          </button>
          <button
            type="button"
            className={`quick-chip${quickAmenity === 'water' ? ' is-active' : ''}`}
            onClick={() => setQuickAmenity((cur) => (cur === 'water' ? null : 'water'))}
          >
            <IconWater size={14} />
            Tanque / Pozo
          </button>
          <button
            type="button"
            className={`quick-chip${quickAmenity === 'pool' ? ' is-active' : ''}`}
            onClick={() => setQuickAmenity((cur) => (cur === 'pool' ? null : 'pool'))}
          >
            Piscina
          </button>
          <button
            type="button"
            className={`quick-chip${quickAmenity === 'security' ? ' is-active' : ''}`}
            onClick={() => setQuickAmenity((cur) => (cur === 'security' ? null : 'security'))}
          >
            <IconShield size={14} />
            Vigilancia
          </button>
        </div>

        <div className="catalog-toolbar">
          <div>
            <p className="eyebrow">Catálogo seleccionado</p>
            <h2>{resultLabel}</h2>
          </div>
          <div className="catalog-toolbar-actions">
            {hasActiveFilters && (
              <button type="button" className="btn btn-secondary" onClick={handleCopySearchLink}>
                <IconShare size={14} />
                Compartir búsqueda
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
                  className={effectiveView === 'list' ? 'btn' : 'btn btn-secondary'}
                  onClick={() => setViewMode('list')}
                >
                  <IconGrid size={14} />
                  Lista
                </button>
                <button
                  type="button"
                  className={`desktop-split-btn ${effectiveView === 'split' ? 'btn' : 'btn btn-secondary'}`}
                  onClick={() => setViewMode('split')}
                >
                  <IconSplit size={14} />
                  Mixta
                </button>
                <button
                  type="button"
                  className={effectiveView === 'map' ? 'btn' : 'btn btn-secondary'}
                  onClick={() => setViewMode('map')}
                >
                  <IconMap size={14} />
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

        {!error && effectiveView === 'split' ? (
          <div className="catalog-split-shell">
            <div>
              {isLoading ? (
                <CatalogSkeletonGrid count={4} />
              ) : displayedProperties.length === 0 ? (
                <div className="empty-state">
                  No hay propiedades que coincidan con los filtros seleccionados.
                </div>
              ) : (
                <div className="property-grid">
                  {displayedProperties.map((property) => (
                    <PropertyCard
                      key={property.id}
                      property={property}
                      highlighted={hoveredPropertyId === property.id}
                      onHover={setHoveredPropertyId}
                    />
                  ))}
                </div>
              )}
            </div>
            <div className="catalog-split-map-col">
              <ListingMap
                properties={displayedProperties}
                area={filters.area}
                onAreaChange={handleAreaChange}
                highlightedId={hoveredPropertyId}
                onSelectProperty={setHoveredPropertyId}
                defaultCenter={
                  Number.isNaN(mapCenter.lat) || Number.isNaN(mapCenter.lng)
                    ? SAN_CRISTOBAL_CENTER
                    : mapCenter
                }
                defaultZoom={mapZoom}
              />
            </div>
          </div>
        ) : (
          <>
            {!error && !commuteSearch && (
              <div className={`catalog-map-pane ${effectiveView === 'map' ? 'is-active' : ''}`}>
                <ListingMap
                  properties={displayedProperties}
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

            <div className={`catalog-list-pane ${effectiveView === 'list' ? 'is-active' : ''}`}>
              {isLoading ? (
                <CatalogSkeletonGrid count={6} />
              ) : displayedProperties.length === 0 ? (
                <div className="empty-state">
                  <p style={{ margin: '0 0 0.75rem', fontWeight: 600, color: 'var(--color-text)' }}>
                    No encontramos propiedades con esa combinación exacta.
                  </p>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setFilters({});
                      setQuickAmenity(null);
                      setCommuteSearch(null);
                    }}
                  >
                    Ver todo el catálogo
                  </button>
                </div>
              ) : (
                <div className="property-grid">
                  {displayedProperties.map((property) => (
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
          </>
        )}

        {/* Bento Visual de Categorías */}
        <section className="category-bento-section" aria-labelledby="category-bento-heading">
          <div className="category-bento-head">
            <div>
              <p className="eyebrow">Colecciones en Táchira</p>
              <h2 id="category-bento-heading">Explora por estilo de propiedad</h2>
            </div>
          </div>
          <div className="category-bento-grid">
            <Link
              href="/inmuebles/quintas-en-venta-san-cristobal"
              className="category-bento-card is-dark"
            >
              <span className="category-bento-icon">
                <IconSpark size={20} />
              </span>
              <div>
                <h3>Quintas y Casas</h3>
                <span className="category-bento-meta">
                  {categoryCounts.quintas > 0
                    ? `${categoryCounts.quintas} disponibles`
                    : 'Explorar categoría'}{' '}
                  <IconArrowRight size={14} />
                </span>
              </div>
            </Link>

            <Link
              href="/inmuebles/apartamentos-en-venta-san-cristobal"
              className="category-bento-card"
            >
              <span className="category-bento-icon">
                <IconBuilding size={20} />
              </span>
              <div>
                <h3>Apartamentos</h3>
                <span className="category-bento-meta">
                  {categoryCounts.apartamentos > 0
                    ? `${categoryCounts.apartamentos} disponibles`
                    : 'Explorar categoría'}{' '}
                  <IconArrowRight size={14} />
                </span>
              </div>
            </Link>

            <Link
              href="/inmuebles/townhouses-en-venta-san-cristobal"
              className="category-bento-card"
            >
              <span className="category-bento-icon">
                <IconShield size={20} />
              </span>
              <div>
                <h3>Townhouses</h3>
                <span className="category-bento-meta">
                  {categoryCounts.townhouses > 0
                    ? `${categoryCounts.townhouses} disponibles`
                    : 'Explorar categoría'}{' '}
                  <IconArrowRight size={14} />
                </span>
              </div>
            </Link>

            <Link href="/inmuebles/alquiler-en-san-cristobal" className="category-bento-card">
              <span className="category-bento-icon">
                <IconMap size={20} />
              </span>
              <div>
                <h3>En Alquiler</h3>
                <span className="category-bento-meta">
                  {categoryCounts.alquiler > 0
                    ? `${categoryCounts.alquiler} disponibles`
                    : 'Explorar categoría'}{' '}
                  <IconArrowRight size={14} />
                </span>
              </div>
            </Link>
          </div>
        </section>

        {/* Alertas y Búsqueda por Trayecto visibles y estilizadas */}
        <section className="catalog-discovery-grid" aria-label="Alertas y búsqueda por cercanía">
          <div className="discovery-card">
            <div className="discovery-card-head">
              <span className="discovery-card-icon">
                <IconBell size={18} />
              </span>
              <div>
                <p className="eyebrow" style={{ marginBottom: 0 }}>
                  Alertas inteligentes
                </p>
                <h2>Avísame cuando entre algo similar</h2>
              </div>
            </div>
            <SaveSearchAlertForm filters={filters} />
          </div>

          <div className="discovery-card">
            <div className="discovery-card-head">
              <span className="discovery-card-icon">
                <IconRoute size={18} />
              </span>
              <div>
                <p className="eyebrow" style={{ marginBottom: 0 }}>
                  Ubicación práctica
                </p>
                <h2>Buscar por tiempo de trayecto</h2>
              </div>
            </div>
            <CommuteSearchControl
              active={commuteSearch}
              onSearch={setCommuteSearch}
              onClear={() => setCommuteSearch(null)}
              isLoading={Boolean(commuteSearch) && isLoading}
              error={commuteError}
            />
          </div>
        </section>
      </main>

      {/* Banda Oscura Editorial para Propietarios (Full-Bleed) */}
      <section className="owner-editorial-band" aria-labelledby="owner-editorial-heading">
        <div className="owner-editorial-inner">
          <div>
            <p className="eyebrow">Propietarios en Táchira y Venezuela</p>
            <h2 id="owner-editorial-heading">
              ¿Quieres vender o conocer el <em>valor real</em> de tu propiedad?
            </h2>
            <p>
              Te acompañamos de principio a fin con diagnóstico de precio en USD, producción
              audiovisual real, difusión en redes y compradores verificados.
            </p>
            <div className="owner-editorial-actions">
              <Link href="/captacion" className="btn">
                Publicar mi propiedad
              </Link>
              <Link href="/valuation" className="btn btn-outline-light">
                Solicitar avalúo
              </Link>
            </div>
          </div>

          <div className="owner-steps-grid">
            <div className="owner-step-card">
              <span className="owner-step-num">01</span>
              <h3>Visita y valoración USD</h3>
              <p>Conocemos tu inmueble y analizamos precios reales cerrados en tu urbanización.</p>
            </div>
            <div className="owner-step-card">
              <span className="owner-step-num">02</span>
              <h3>Foto, video y difusión</h3>
              <p>Material real cuidado para portal web, Estados de WhatsApp e Instagram.</p>
            </div>
            <div className="owner-step-card">
              <span className="owner-step-num">03</span>
              <h3>Visitas y cierre seguro</h3>
              <p>Filtramos interesados reales y coordinamos cada paso hasta la firma.</p>
            </div>
          </div>
        </div>
      </section>

      <div className="page" style={{ paddingTop: '1rem' }}>
        {quotes.length > 0 && (
          <section style={{ marginBottom: '3rem' }} aria-labelledby="home-testimonials-heading">
            <p className="eyebrow">Confianza demostrada</p>
            <h2 id="home-testimonials-heading" style={{ margin: '0 0 0.4rem', fontSize: 'clamp(1.7rem, 3vw, 2.3rem)' }}>
              Lo que opinan nuestros clientes
            </h2>
            <div className="testimonial-grid">
              {quotes.slice(0, 3).map((item) => (
                <blockquote
                  key={`${item.author}-${item.quote.slice(0, 24)}`}
                  className="testimonial-card"
                >
                  <p>{item.quote}</p>
                  <footer>
                    <strong>{item.author}</strong>
                    {item.place ? ` · ${item.place}` : ''}
                  </footer>
                </blockquote>
              ))}
            </div>
          </section>
        )}

        <section className="seo-faq" aria-labelledby="seo-faq-heading">
          <div className="seo-faq-layout">
            <div className="seo-faq-intro">
              <p className="eyebrow">Guía para compradores y propietarios</p>
              <h2 id="seo-faq-heading">
                Preguntas frecuentes sobre bienes raíces en Táchira
              </h2>
              <p className="seo-directory-lead">
                Resolvemos las dudas más comunes sobre compra, alquiler, documentación y avalúos en
                San Cristóbal y Venezuela.
              </p>
              <Link href="/contacto" className="btn btn-secondary">
                Hacer una consulta directa
              </Link>
            </div>
            <div className="seo-faq-list" style={{ marginTop: 0 }}>
              {HOME_FAQS.map((faq) => (
                <details key={faq.question} className="seo-faq-item">
                  <summary>{faq.question}</summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="seo-directory" aria-labelledby="seo-directory-heading">
          <p className="eyebrow">Búsquedas frecuentes en Venezuela</p>
          <h2 id="seo-directory-heading">Directorio por categoría</h2>
          <div className="seo-category-grid" style={{ marginTop: '1rem' }}>
            {SEO_LANDINGS.map((landing) => (
              <Link
                key={landing.slug}
                href={`/inmuebles/${landing.slug}`}
                className="seo-category-pill"
              >
                {landing.shortLabel}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function CatalogSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="property-grid" aria-busy="true" aria-label="Cargando propiedades">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="skeleton-card">
          <div className="skeleton skeleton-card-media" />
          <div className="skeleton-card-body">
            <div className="skeleton" style={{ height: '1.6rem', width: '48%' }} />
            <div className="skeleton" style={{ height: '1.15rem', width: '84%' }} />
            <div className="skeleton" style={{ height: '0.9rem', width: '62%' }} />
            <div className="skeleton" style={{ height: '0.9rem', width: '92%', marginTop: '0.4rem' }} />
          </div>
        </div>
      ))}
    </div>
  );
}
