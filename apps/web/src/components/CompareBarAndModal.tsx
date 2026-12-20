'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useAppUi } from './AppUiProvider';
import { resolveImageUrl } from '../lib/config';
import {
  buildWhatsAppLink,
  formatListingPrice,
  formatPricePerM2,
  formatPropertyLocation,
  formatSurface,
  propertyTypeLabel,
} from '../lib/format';
import { buildPropertyPath } from '../lib/propertyUrl';
import { IconCheck, IconClose, IconCompare, IconWhatsApp } from './Icons';

export function CompareBarAndModal() {
  const {
    compareList,
    removeCompare,
    clearCompare,
    isCompareModalOpen,
    openCompareModal,
    closeCompareModal,
    whatsappDigits,
    businessName,
  } = useAppUi();

  useEffect(() => {
    if (!isCompareModalOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeCompareModal();
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('has-sheet-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('has-sheet-open');
    };
  }, [isCompareModalOpen, closeCompareModal]);

  if (compareList.length === 0) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const whatsappMessage = [
    `Hola ${businessName}, estoy comparando estas ${compareList.length} propiedades y me gustaría información:`,
    ...compareList.map((prop, index) => {
      const title = prop.title?.trim() || propertyTypeLabel(prop.type);
      const price = formatListingPrice(prop.price, prop.operationType);
      return `${index + 1}. ${title} (${price}) — ${origin}${buildPropertyPath(prop)}`;
    }),
  ].join('\n');

  const rows: Array<{
    label: string;
    render: (p: (typeof compareList)[number]) => string | boolean | null;
  }> = [
    { label: 'Precio / m²', render: (p) => formatPricePerM2(p.price, p.surfaceM2) ?? '—' },
    { label: 'Ubicación', render: (p) => formatPropertyLocation(p) || '—' },
    { label: 'Construcción', render: (p) => (p.surfaceM2 ? formatSurface(p.surfaceM2) : '—') },
    { label: 'Terreno', render: (p) => (p.landSurfaceM2 ? formatSurface(p.landSurfaceM2) : '—') },
    { label: 'Habitaciones', render: (p) => (p.bedrooms !== null ? `${p.bedrooms} hab.` : '—') },
    { label: 'Baños', render: (p) => (p.bathrooms !== null ? `${p.bathrooms} baños` : '—') },
    { label: 'Estacionamiento', render: (p) => (p.parkingSpaces !== null ? `${p.parkingSpaces} puestos` : '—') },
    { label: 'Planta eléctrica', render: (p) => Boolean(p.hasPowerPlant) },
    { label: 'Tanque / Pozo', render: (p) => Boolean(p.hasCistern || p.hasWaterWell) },
    { label: 'Vigilancia', render: (p) => Boolean(p.hasSecurity || p.isGatedCommunity) },
    { label: 'Piscina', render: (p) => Boolean(p.hasPool) },
  ];

  return (
    <>
      {!isCompareModalOpen && (
        <div className="compare-tray" role="region" aria-label="Comparador de propiedades">
          <div className="compare-tray-thumbs">
            {compareList.map((prop) => (
              <span key={prop.id} className="compare-tray-thumb" title={prop.title ?? propertyTypeLabel(prop.type)}>
                {prop.coverPhotoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={resolveImageUrl(prop.coverPhotoUrl, 320)} alt="" />
                ) : null}
              </span>
            ))}
          </div>
          <span className="compare-tray-label">
            Comparar ({compareList.length}/3)
          </span>
          <button
            type="button"
            className="btn"
            disabled={compareList.length < 2}
            onClick={openCompareModal}
          >
            <IconCompare size={15} />
            Ver tabla
          </button>
          <button
            type="button"
            className="compare-tray-clear"
            aria-label="Limpiar comparador"
            onClick={clearCompare}
          >
            <IconClose size={16} />
          </button>
        </div>
      )}

      {isCompareModalOpen && (
        <div
          className="confirm-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Comparación de propiedades"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeCompareModal();
          }}
        >
          <div className="compare-modal">
            <div className="compare-modal-head">
              <div>
                <p className="eyebrow" style={{ marginBottom: '0.15rem' }}>
                  Análisis lado a lado
                </p>
                <h2>Comparar propiedades ({compareList.length})</h2>
              </div>
              <button
                type="button"
                className="btn-icon-circle"
                aria-label="Cerrar comparador"
                onClick={closeCompareModal}
              >
                <IconClose size={18} />
              </button>
            </div>

            <div className="compare-table-scroll">
              <table className="compare-table">
                <thead>
                  <tr>
                    <th>Propiedad</th>
                    {compareList.map((prop) => {
                      const title = prop.title?.trim() || propertyTypeLabel(prop.type);
                      return (
                        <th key={prop.id}>
                          <div className="compare-prop-head">
                            {prop.coverPhotoUrl && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={resolveImageUrl(prop.coverPhotoUrl, 640)} alt={title} />
                            )}
                            <Link
                              href={buildPropertyPath(prop)}
                              className="compare-prop-head-title"
                              onClick={closeCompareModal}
                            >
                              {title}
                            </Link>
                            <span className="compare-prop-head-price">
                              {formatListingPrice(prop.price, prop.operationType)}
                            </span>
                            <button
                              type="button"
                              className="story-link-btn"
                              style={{ alignSelf: 'flex-start', fontSize: '0.76rem' }}
                              onClick={() => removeCompare(prop.id)}
                            >
                              Quitar
                            </button>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.label}>
                      <td>{row.label}</td>
                      {compareList.map((prop) => {
                        const value = row.render(prop);
                        return (
                          <td key={`${row.label}-${prop.id}`} className="compare-cell">
                            {typeof value === 'boolean' ? (
                              value ? (
                                <span className="compare-check" aria-label="Sí">
                                  <IconCheck size={16} />
                                </span>
                              ) : (
                                <span className="compare-dash">—</span>
                              )
                            ) : (
                              value
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', justifyContent: 'space-between' }}>
              <button type="button" className="btn btn-secondary" onClick={clearCompare}>
                Limpiar selección
              </button>
              {whatsappDigits && (
                <a
                  href={buildWhatsAppLink(whatsappDigits, whatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-obsidian"
                >
                  <IconWhatsApp size={17} />
                  Consultar estas {compareList.length} opciones por WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
