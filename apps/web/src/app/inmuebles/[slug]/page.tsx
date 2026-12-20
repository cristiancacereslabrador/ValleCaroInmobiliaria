import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getServerBrokerSettings, getServerPublishedProperties } from '../../../lib/api/server';
import { PropertyCard } from '../../../components/PropertyCard';
import { WhatsAppCta } from '../../../components/WhatsAppCta';
import { buildCollectionJsonLd, buildPageMetadata, safeJsonLd } from '../../../lib/seo';
import {
  SEO_LANDINGS,
  filterPropertiesForLanding,
  getSeoLandingBySlug,
} from '../../../lib/seoLandings';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const landing = getSeoLandingBySlug(params.slug);
  const settings = await getServerBrokerSettings();

  if (!landing) {
    return buildPageMetadata({
      title: 'Propiedades en San Cristóbal, Táchira',
      description: 'Explora propiedades en venta y alquiler en San Cristóbal, Táchira, Venezuela.',
      path: `/inmuebles/${params.slug}`,
      settings,
      noIndex: true,
    });
  }

  return buildPageMetadata({
    title: landing.metaTitle,
    description: landing.metaDescription,
    path: `/inmuebles/${landing.slug}`,
    settings,
  });
}

export default async function SeoCategoryLandingPage({
  params,
}: {
  params: { slug: string };
}) {
  const landing = getSeoLandingBySlug(params.slug);
  if (!landing) {
    notFound();
  }

  const [allProperties, settings] = await Promise.all([
    getServerPublishedProperties(),
    getServerBrokerSettings(),
  ]);

  const matching = filterPropertiesForLanding(allProperties, landing);
  const displayProperties = matching.length > 0 ? matching : allProperties.slice(0, 6);
  const isFallback = matching.length === 0 && allProperties.length > 0;
  const whatsapp = settings?.whatsapp?.trim() || '';

  const collectionJsonLd = buildCollectionJsonLd({
    name: landing.h1,
    description: landing.metaDescription,
    path: `/inmuebles/${landing.slug}`,
    properties: displayProperties,
  });

  const relatedLandings = SEO_LANDINGS.filter((item) => item.slug !== landing.slug);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(collectionJsonLd) }}
      />
      <main className="page seo-landing-page">
        <header className="seo-landing-banner">
          <p className="breadcrumb">
            <Link href="/">Catálogo</Link>
            <span> / </span>
            <span>{landing.shortLabel}</span>
          </p>
          <p className="eyebrow">{landing.eyebrow}</p>
          <h1>{landing.h1}</h1>
          <p className="page-subtitle">{landing.intro}</p>
          <div className="seo-landing-actions">
            {whatsapp && (
              <WhatsAppCta
                className="btn"
                digits={whatsapp}
                message={`Hola, busco información sobre: ${landing.h1}.`}
              >
                Consultar por WhatsApp
              </WhatsAppCta>
            )}
            <Link href="/captacion" className="btn btn-secondary">
              Publicar mi inmueble
            </Link>
            <Link href="/" className="btn btn-secondary">
              Ver mapa y filtros
            </Link>
          </div>
        </header>

        <section className="seo-landing-results">
          <div className="seo-landing-results-head">
            <h2>
              {matching.length > 0
                ? `${matching.length} ${matching.length === 1 ? 'propiedad disponible' : 'propiedades disponibles'}`
                : 'Otras propiedades destacadas en San Cristóbal y Táchira'}
            </h2>
            {isFallback && (
              <p className="page-subtitle" style={{ marginTop: '0.35rem' }}>
                En este momento estamos actualizando captaciones en esta categoría. Escríbenos por
                WhatsApp para opciones privadas o revisa estas propiedades disponibles:
              </p>
            )}
          </div>

          {displayProperties.length === 0 ? (
            <div className="empty-state">
              Contáctanos por WhatsApp para conocer las captaciones disponibles en esta categoría.
            </div>
          ) : (
            <div className="property-grid">
              {displayProperties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          )}
        </section>

        <section className="seo-guide-card">
          <p className="eyebrow">Guía local</p>
          <h2>{landing.localGuideTitle}</h2>
          <p>{landing.localGuideBody}</p>
          <div className="seo-zones-list" aria-label="Zonas de cobertura">
            {landing.zones.map((zone) => (
              <Link
                key={zone}
                href={`/?q=${encodeURIComponent(zone)}`}
                className="seo-zone-chip"
              >
                {zone}
              </Link>
            ))}
          </div>
        </section>

        <section className="seo-directory">
          <p className="eyebrow">Más búsquedas inmobiliarias</p>
          <h2>Otras categorías en San Cristóbal, Táchira y Venezuela</h2>
          <div className="seo-category-grid" style={{ marginTop: '1rem' }}>
            {relatedLandings.map((item) => (
              <Link
                key={item.slug}
                href={`/inmuebles/${item.slug}`}
                className="seo-category-pill"
              >
                {item.shortLabel}
              </Link>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
