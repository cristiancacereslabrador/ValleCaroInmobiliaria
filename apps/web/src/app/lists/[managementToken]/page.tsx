'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  getSavedPropertyListByManagementToken,
  removePropertyFromSavedList,
  type SavedPropertyListManagementView,
} from '../../../lib/api/savedPropertyLists';
import { ApiError } from '../../../lib/api/client';
import { PropertyCard } from '../../../components/PropertyCard';
import { rememberSavedPropertyList } from '../../../lib/savedListsStorage';
import { useAppUi } from '../../../components/AppUiProvider';
import { buildWhatsAppLink, formatListingPrice, propertyTypeLabel } from '../../../lib/format';
import { IconShare, IconWhatsApp } from '../../../components/Icons';

export default function ManageSavedPropertyListPage({
  params,
}: {
  params: { managementToken: string };
}) {
  const { showToast, whatsappDigits, businessName } = useAppUi();
  const [list, setList] = useState<SavedPropertyListManagementView | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState('');

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    getSavedPropertyListByManagementToken(params.managementToken)
      .then((data) => {
        if (cancelled) return;
        setList(data);
        rememberSavedPropertyList({
          id: data.id,
          name: data.name,
          managementToken: data.managementToken,
          shareToken: data.shareToken,
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiError && err.status === 404
              ? 'Esta lista no existe o el enlace de gestión no es válido.'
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
  }, [params.managementToken]);

  useEffect(() => {
    if (list && typeof window !== 'undefined') {
      setShareUrl(`${window.location.origin}/lists/shared/${list.shareToken}`);
    }
  }, [list]);

  async function handleRemove(propertyId: string) {
    if (!list) return;
    setRemovingId(propertyId);
    setError(null);
    try {
      await removePropertyFromSavedList(list.managementToken, propertyId);
      setList({ ...list, properties: list.properties.filter((p) => p.id !== propertyId) });
      showToast('Propiedad quitada de la lista.');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo quitar la propiedad de la lista.',
      );
    } finally {
      setRemovingId(null);
    }
  }

  async function handleCopyShareLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Enlace de lista copiado.');
    } catch {
      showToast('No se pudo copiar el enlace.', 'error');
    }
  }

  if (isLoading) {
    return (
      <main className="page">
        <div className="skeleton" style={{ height: '2.5rem', width: '40%', marginBottom: '1.5rem' }} />
        <div className="skeleton" style={{ height: '140px', borderRadius: '16px' }} />
      </main>
    );
  }

  if (error || !list) {
    return (
      <main className="page">
        <div className="status-center-card">
          <p className="eyebrow">Lista no disponible</p>
          <h1>{error ?? 'Lista no encontrada.'}</h1>
          <div className="status-center-actions">
            <Link href="/" className="btn btn-obsidian">
              Volver al catálogo
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const advisorWhatsAppMessage = [
    `Hola ${businessName}, quiero consultar por mi lista "${list.name}" (${list.properties.length} propiedades):`,
    ...list.properties.map(
      (p, i) =>
        `${i + 1}. ${p.title?.trim() || propertyTypeLabel(p.type)} (${formatListingPrice(p.price, p.operationType)})`,
    ),
    shareUrl ? `Ver lista: ${shareUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const shareFamilyWhatsApp = `https://wa.me/?text=${encodeURIComponent(
    `Mira esta selección de propiedades "${list.name}": ${shareUrl}`,
  )}`;

  return (
    <main className="page page-editorial">
      <div className="saved-list-header">
        <div>
          <p className="eyebrow">Selección privada</p>
          <h1>{list.name}</h1>
          <p className="spinner-text">
            {list.properties.length}{' '}
            {list.properties.length === 1 ? 'propiedad guardada' : 'propiedades guardadas'}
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
            Consultar estas {list.properties.length} opciones por WhatsApp
          </a>
        )}
      </div>

      <div className="section">
        <h2>Compartir esta selección</h2>
        <p className="spinner-text" style={{ marginTop: 0 }}>
          Envía este enlace de solo lectura a tu pareja o familia para revisar las opciones juntos.
        </p>
        <div className="share-link-box">
          <input
            type="text"
            readOnly
            value={shareUrl}
            onFocus={(event) => event.target.select()}
          />
          <button type="button" className="btn btn-secondary" onClick={handleCopyShareLink}>
            <IconShare size={15} />
            Copiar enlace
          </button>
          {shareUrl && (
            <a
              href={shareFamilyWhatsApp}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-obsidian"
            >
              <IconWhatsApp size={15} />
              Enviar por WhatsApp
            </a>
          )}
        </div>
      </div>

      {list.properties.length === 0 ? (
        <div className="empty-state">
          Todavía no has añadido propiedades a esta lista.
          <div style={{ marginTop: '1rem' }}>
            <Link href="/" className="btn btn-obsidian">
              Explorar catálogo
            </Link>
          </div>
        </div>
      ) : (
        <div className="property-grid">
          {list.properties.map((property) => (
            <div key={property.id}>
              <PropertyCard property={property} />
              <div className="saved-list-item-remove" style={{ marginTop: '0.55rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-block"
                  disabled={removingId === property.id}
                  onClick={() => handleRemove(property.id)}
                >
                  {removingId === property.id ? 'Quitando…' : 'Quitar de la lista'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
