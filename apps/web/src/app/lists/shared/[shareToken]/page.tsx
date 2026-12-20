'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  getSavedPropertyListByShareToken,
  type SavedPropertyListPublicView,
} from '../../../../lib/api/savedPropertyLists';
import { ApiError } from '../../../../lib/api/client';
import { PropertyCard } from '../../../../components/PropertyCard';
import { useAppUi } from '../../../../components/AppUiProvider';
import { buildWhatsAppLink, formatListingPrice, propertyTypeLabel } from '../../../../lib/format';
import { IconWhatsApp } from '../../../../components/Icons';

export default function SharedSavedPropertyListPage({
  params,
}: {
  params: { shareToken: string };
}) {
  const { whatsappDigits, businessName } = useAppUi();
  const [list, setList] = useState<SavedPropertyListPublicView | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    getSavedPropertyListByShareToken(params.shareToken)
      .then((data) => {
        if (!cancelled) setList(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiError && err.status === 404
              ? 'Este enlace de lista compartida no existe o ya no está disponible.'
              : 'No se pudo cargar la lista.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [params.shareToken]);

  if (isLoading) {
    return (
      <main className="page">
        <div className="skeleton" style={{ height: '2.5rem', width: '40%', marginBottom: '1.5rem' }} />
        <div className="property-grid">
          <div className="skeleton" style={{ height: '320px', borderRadius: '16px' }} />
          <div className="skeleton" style={{ height: '320px', borderRadius: '16px' }} />
        </div>
      </main>
    );
  }

  if (error || !list) {
    return (
      <main className="page">
        <div className="status-center-card">
          <p className="eyebrow">Selección compartida</p>
          <h1>{error ?? 'Lista no encontrada.'}</h1>
          <div className="status-center-actions">
            <Link href="/" className="btn btn-obsidian">
              Ir al catálogo
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const advisorWhatsAppMessage = [
    `Hola ${businessName}, vi esta selección compartida "${list.name}" y quiero consultar:`,
    ...list.properties.map(
      (p, i) =>
        `${i + 1}. ${p.title?.trim() || propertyTypeLabel(p.type)} (${formatListingPrice(p.price, p.operationType)})`,
    ),
  ].join('\n');

  return (
    <main className="page page-editorial">
      <div className="saved-list-header">
        <div>
          <p className="eyebrow">Selección compartida</p>
          <h1>{list.name}</h1>
          <p className="spinner-text">
            {list.properties.length}{' '}
            {list.properties.length === 1 ? 'propiedad' : 'propiedades'} · lista de solo lectura
          </p>
        </div>
        {whatsappDigits && list.properties.length > 0 && (
          <a
            href={buildWhatsAppLink(whatsappDigits, advisorWhatsAppMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp"
          >
            <IconWhatsApp size={17} />
            Consultar por WhatsApp
          </a>
        )}
      </div>

      {list.properties.length === 0 ? (
        <div className="empty-state">Esta lista todavía no tiene propiedades.</div>
      ) : (
        <div className="property-grid">
          {list.properties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      )}
    </main>
  );
}
