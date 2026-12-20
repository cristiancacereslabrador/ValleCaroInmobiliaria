'use client';

import { useEffect, useState } from 'react';
import { getBrokerSettings } from '../../lib/api/brokerSettings';
import type { BrokerSettings } from '../../lib/api/types';
import { FALLBACK_PORTAL_NAME } from '../../lib/branding';
import { buildWhatsAppLink } from '../../lib/format';
import { SocialLinks } from '../../components/SocialLinks';
import { LeadForm } from '../../components/LeadForm';
import { IconClock, IconMail, IconMap, IconPhone, IconPin, IconWhatsApp } from '../../components/Icons';

export default function ContactPage() {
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
        if (!cancelled) setError('No se pudo cargar la información de contacto.');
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
        <div className="skeleton" style={{ height: '3rem', width: '40%', marginBottom: '1.5rem' }} />
        <div className="contact-grid">
          <div className="skeleton" style={{ height: '340px', borderRadius: '16px' }} />
          <div className="skeleton" style={{ height: '340px', borderRadius: '16px' }} />
        </div>
      </main>
    );
  }

  const name = settings?.businessName?.trim() || FALLBACK_PORTAL_NAME;
  const whatsapp = settings?.whatsapp?.trim() || '';

  return (
    <main className="page page-editorial">
      <p className="eyebrow">Atención directa</p>
      <h1 style={{ marginBottom: '0.5rem' }}>
        Hablemos de tu <em>próxima propiedad</em>
      </h1>
      <p className="page-subtitle" style={{ maxWidth: '58ch', marginBottom: '2rem' }}>
        Escríbenos para agendar una visita, consultar disponibilidad o recibir asesoría personalizada
        en San Cristóbal y Táchira.
      </p>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="contact-grid">
        <div className="section contact-card">
          <p className="eyebrow">Oficina y canales</p>
          <h2>{name}</h2>
          {settings?.advisorName && (
            <p className="spinner-text" style={{ marginTop: '-0.3rem', marginBottom: '1rem' }}>
              {settings.advisorName}
              {settings.advisorTitle ? ` · ${settings.advisorTitle}` : ''}
            </p>
          )}

          <ul className="contact-info-list">
            {settings?.officeAddress && (
              <li>
                <span className="contact-info-icon">
                  <IconPin size={17} />
                </span>
                <div>
                  <strong>Oficina</strong>
                  <div className="spinner-text">{settings.officeAddress}</div>
                </div>
              </li>
            )}
            {settings?.phone && (
              <li>
                <span className="contact-info-icon">
                  <IconPhone size={17} />
                </span>
                <div>
                  <strong>Teléfono</strong>
                  <div className="spinner-text">{settings.phone}</div>
                </div>
              </li>
            )}
            {settings?.email && (
              <li>
                <span className="contact-info-icon">
                  <IconMail size={17} />
                </span>
                <div>
                  <strong>Correo electrónico</strong>
                  <div>
                    <a href={`mailto:${settings.email}`}>{settings.email}</a>
                  </div>
                </div>
              </li>
            )}
            {settings?.businessHours && (
              <li>
                <span className="contact-info-icon">
                  <IconClock size={17} />
                </span>
                <div>
                  <strong>Horario de atención</strong>
                  <div className="spinner-text">{settings.businessHours}</div>
                </div>
              </li>
            )}
            {settings?.coverageText && (
              <li>
                <span className="contact-info-icon">
                  <IconMap size={17} />
                </span>
                <div>
                  <strong>Cobertura</strong>
                  <div className="spinner-text">{settings.coverageText}</div>
                </div>
              </li>
            )}
          </ul>

          {whatsapp && (
            <div style={{ marginTop: '1.35rem' }}>
              <a
                className="btn btn-whatsapp btn-block"
                href={buildWhatsAppLink(whatsapp, `Hola, escribo a ${name}. Quiero agendar una visita.`)}
                target="_blank"
                rel="noreferrer"
              >
                <IconWhatsApp size={18} />
                Escribir por WhatsApp ahora
              </a>
            </div>
          )}

          {(settings?.instagram || settings?.facebook || settings?.tiktok || whatsapp) && (
            <div style={{ marginTop: '1.25rem' }}>
              <p className="eyebrow" style={{ marginBottom: '0.35rem' }}>
                Redes sociales
              </p>
              <SocialLinks
                instagram={settings?.instagram}
                facebook={settings?.facebook}
                tiktok={settings?.tiktok}
                whatsapp={whatsapp}
                whatsappMessage={`Hola, escribo a ${name}.`}
              />
            </div>
          )}
        </div>

        <div className="section contact-card">
          <p className="eyebrow">Mensaje directo</p>
          <h2>Agenda una visita</h2>
          <p className="spinner-text" style={{ marginTop: 0 }}>
            Deja tus datos y te respondemos a la brevedad por el canal que prefieras.
          </p>
          <LeadForm />
        </div>
      </div>
    </main>
  );
}
