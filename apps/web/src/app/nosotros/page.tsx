'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getBrokerSettings } from '../../lib/api/brokerSettings';
import type { BrokerSettings } from '../../lib/api/types';
import { resolveMediaUrl } from '../../lib/config';
import { buildWhatsAppLink } from '../../lib/format';
import { FALLBACK_ABOUT_TEXT, FALLBACK_PORTAL_NAME } from '../../lib/branding';
import { DEFAULT_TESTIMONIALS, parseTestimonials } from '../../lib/testimonials';
import { SocialLinks } from '../../components/SocialLinks';
import { IconWhatsApp } from '../../components/Icons';

export default function AboutPage() {
  const [settings, setSettings] = useState<BrokerSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getBrokerSettings()
      .then((data) => {
        if (!cancelled) setSettings(data);
      })
      .catch(() => {
        if (!cancelled) setError('No se pudo cargar la información.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) {
    return (
      <main className="page page-editorial">
        <div className="skeleton" style={{ height: '3rem', width: '38%', marginBottom: '1.5rem' }} />
        <div className="skeleton" style={{ height: '340px', borderRadius: '20px' }} />
      </main>
    );
  }

  const name = settings?.businessName?.trim() || FALLBACK_PORTAL_NAME;
  const whatsapp = settings?.whatsapp?.trim() || '';
  const testimonials = parseTestimonials(settings?.testimonials);
  const quotes = testimonials.length > 0 ? testimonials : DEFAULT_TESTIMONIALS;

  return (
    <main className="page page-editorial">
      <p className="eyebrow">Asesoría inmobiliaria</p>
      <h1 style={{ marginBottom: '1.75rem' }}>
        Sobre <em>{name}</em>
      </h1>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="section">
        <div className="about-section">
          {settings?.photoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resolveMediaUrl(settings.photoUrl)}
              alt={settings.advisorName ?? name}
              className="about-photo"
            />
          )}
          <div>
            <h2 style={{ fontSize: '1.85rem', marginBottom: '0.35rem' }}>{name}</h2>
            {settings?.slogan && (
              <p className="page-subtitle" style={{ marginBottom: '0.85rem' }}>
                {settings.slogan}
              </p>
            )}
            {settings?.advisorName && (
              <p className="advisor-line" style={{ marginBottom: '0.85rem' }}>
                <strong>{settings.advisorName}</strong>
                {settings.advisorTitle ? ` · ${settings.advisorTitle}` : ''}
              </p>
            )}
            {settings?.aboutText ? (
              <p className="property-description">{settings.aboutText}</p>
            ) : (
              <p className="property-description">{FALLBACK_ABOUT_TEXT}</p>
            )}
            {settings?.coverageText && (
              <p className="spinner-text" style={{ marginTop: '0.85rem' }}>
                <strong>Cobertura:</strong> {settings.coverageText}
              </p>
            )}

            <SocialLinks
              instagram={settings?.instagram}
              facebook={settings?.facebook}
              tiktok={settings?.tiktok}
              whatsapp={whatsapp}
              whatsappMessage={`Hola, quiero conocer ${name}.`}
            />

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1.35rem' }}>
              {whatsapp && (
                <a
                  className="btn btn-whatsapp"
                  href={buildWhatsAppLink(whatsapp, `Hola, quiero conocer ${name}.`)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <IconWhatsApp size={17} />
                  Escribir a {settings?.advisorName?.split(' ')[0] || 'un asesor'}
                </a>
              )}
              <Link href="/contacto" className="btn btn-secondary">
                Ver oficina y horario
              </Link>
            </div>
          </div>
        </div>
      </div>

      {quotes.length > 0 && (
        <section className="testimonials">
          <p className="eyebrow">Referencias verificadas</p>
          <h2 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.3rem)', margin: '0 0 0.35rem' }}>
            Lo que dicen nuestros clientes
          </h2>
          <p className="page-subtitle" style={{ marginBottom: '1.25rem' }}>
            Experiencias reales de propietarios y compradores en San Cristóbal y Táchira.
          </p>
          <div className="testimonial-grid">
            {quotes.map((item) => (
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
    </main>
  );
}
