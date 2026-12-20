'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  getAdminPropertyStoryCardUrl,
  type StoryCardBadge,
  type StoryCardFormat,
  type StoryCardTheme,
} from '../lib/api/properties';
import { MediaType, type Property } from '../lib/api/types';
import { resolveImageUrl } from '../lib/config';
import { propertyTypeLabel } from '../lib/format';
import {
  buildInstagramCaption,
  buildPropertyShareCaption,
  buildPropertyShortPath,
  buildTeaserCaption,
} from '../lib/propertyUrl';

interface StoryCardModalProps {
  property: Property | null;
  onClose: () => void;
}

const BADGE_OPTIONS: Array<{ value: StoryCardBadge; label: string }> = [
  { value: '', label: 'Estándar' },
  { value: 'nuevo', label: 'Nuevo ingreso' },
  { value: 'precio', label: 'Bajó de precio' },
  { value: 'exclusiva', label: 'Exclusiva' },
  { value: 'financiamiento', label: 'Financiamiento' },
  { value: 'oportunidad', label: 'Oportunidad' },
  { value: 'vendida', label: 'Vendida' },
];

const CTA_PRESETS = [
  { label: 'WhatsApp (teléfono)', value: '' },
  { label: 'Enlace en siguiente estado', value: 'Toca el siguiente estado para ver fotos' },
  { label: 'Responde "INFO" para video', value: 'Responde "INFO" para video y detalles' },
  { label: 'Agenda tu visita hoy', value: 'Agenda tu visita hoy por WhatsApp' },
];

export function StoryCardModal({ property, onClose }: StoryCardModalProps) {
  const [format, setFormat] = useState<StoryCardFormat>('story');
  const [theme, setTheme] = useState<StoryCardTheme>('dark');
  const [badge, setBadge] = useState<StoryCardBadge>('');
  const [hidePrice, setHidePrice] = useState(false);
  const [includeQr, setIncludeQr] = useState(false);
  const [cta, setCta] = useState('');
  const [selectedMediaIds, setSelectedMediaIds] = useState<string[]>([]);

  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);

  const propertyPhotos = useMemo(() => {
    if (!property) return [];
    return (property.media ?? [])
      .filter((item) => item.type === MediaType.PHOTO)
      .slice()
      .sort((a, b) => (a.isCover === b.isCover ? a.position - b.position : a.isCover ? -1 : 1));
  }, [property]);

  // Al abrir una propiedad nueva, preselecciona la portada (o las primeras 4 si se elige collage).
  useEffect(() => {
    if (!property) return;
    setFormat('story');
    setTheme('dark');
    setBadge('');
    setHidePrice(false);
    setIncludeQr(false);
    setCta('');
    setFeedback(null);
    setSelectedMediaIds(propertyPhotos.length > 0 ? [propertyPhotos[0].id] : []);
  }, [property?.id, propertyPhotos.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const mediaKey = selectedMediaIds.join(',');

  useEffect(() => {
    if (!property) return;
    let cancelled = false;
    let objectUrl: string | null = null;

    const timer = window.setTimeout(() => {
      setIsLoading(true);
      setError(null);

      const endpoint = getAdminPropertyStoryCardUrl(property.id, {
        format,
        theme,
        mediaIds: selectedMediaIds,
        badge,
        hidePrice,
        cta,
        includeQr,
      });

      fetch(endpoint, { credentials: 'include', cache: 'no-store' })
        .then(async (res) => {
          if (!res.ok) {
            throw new Error('No se pudo generar la imagen. Verifica que tu sesión siga activa.');
          }
          return res.blob();
        })
        .then((blob) => {
          if (cancelled) return;
          objectUrl = URL.createObjectURL(blob);
          setImageBlob(blob);
          setImageUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return objectUrl;
          });
        })
        .catch((err) => {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : 'No se pudo generar la imagen.');
          }
        })
        .finally(() => {
          if (!cancelled) setIsLoading(false);
        });
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [property, format, theme, mediaKey, badge, hidePrice, cta, includeQr]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!property) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [property, onClose]);

  if (!property) return null;

  const heading = property.title?.trim() || propertyTypeLabel(property.type);
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://www.lisethvalladares.com';
  const shortUrl = `${origin}${buildPropertyShortPath(property)}`;
  const shortDisplayUrl = shortUrl.replace(/^https?:\/\/(?:www\.)?/i, '');
  const waCaption = buildPropertyShareCaption(property, shortUrl);
  const igCaption = buildInstagramCaption(property, shortUrl, hidePrice);
  const teaserCaption = buildTeaserCaption(property);
  const isCollage = selectedMediaIds.length >= 2;
  const filename = `${isCollage ? 'collage-' : ''}${format === 'story' ? 'estado' : 'post'}-${property.id.slice(0, 8)}.jpg`;

  function togglePhoto(mediaId: string) {
    setSelectedMediaIds((prev) => {
      if (prev.includes(mediaId)) {
        // Mantiene al menos 1 foto seleccionada.
        return prev.length > 1 ? prev.filter((id) => id !== mediaId) : prev;
      }
      if (prev.length >= 4) {
        return [...prev.slice(0, 3), mediaId];
      }
      return [...prev, mediaId];
    });
  }

  function applySingleCover() {
    if (propertyPhotos.length > 0) {
      setSelectedMediaIds([propertyPhotos[0].id]);
    }
  }

  function applyAutoCollage() {
    if (propertyPhotos.length >= 2) {
      setSelectedMediaIds(propertyPhotos.slice(0, 4).map((item) => item.id));
    }
  }

  function triggerDownload(blob: Blob) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function handleShareOrDownload() {
    if (!imageBlob) return;
    setIsSharing(true);
    setFeedback(null);
    try {
      const file = new File([imageBlob], filename, { type: 'image/jpeg' });
      const nav = navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
      };
      if (typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files: [file] }))) {
        await nav.share({
          files: [file],
          title: heading,
          text: waCaption,
        });
        setFeedback('Lista para publicar en tu Estado o Story.');
        return;
      }
      triggerDownload(imageBlob);
      setFeedback('Imagen descargada. Súbela a tu Estado de WhatsApp o Story de Instagram.');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      triggerDownload(imageBlob);
      setFeedback('Imagen descargada.');
    } finally {
      setIsSharing(false);
    }
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback(`${label} copiado al portapapeles.`);
    } catch {
      setFeedback('No se pudo copiar automáticamente.');
    }
  }

  return (
    <div
      className="confirm-backdrop story-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="story-modal story-modal-wide">
        <div className="story-modal-header">
          <div>
            <p className="eyebrow">Estudio promocional</p>
            <h2 id="story-modal-title">{heading}</h2>
          </div>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cerrar
          </button>
        </div>

        <div className="story-studio-grid">
          <div className="story-studio-preview">
            <div className="story-preview-stage">
              {isLoading && !imageUrl ? (
                <p className="spinner-text">Diseñando imagen…</p>
              ) : imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrl}
                  alt={`Flyer promocional de ${heading}`}
                  className={`story-preview-img ${isLoading ? 'is-updating' : ''}`}
                />
              ) : null}
            </div>
            {isLoading && imageUrl && <p className="field-hint">Actualizando diseño…</p>}
          </div>

          <div className="story-studio-controls">
            <div className="story-control-group">
              <span className="story-control-label">Formato y estilo</span>
              <div className="story-chip-row">
                <button
                  type="button"
                  className={format === 'story' ? 'btn' : 'btn btn-secondary'}
                  onClick={() => setFormat('story')}
                >
                  Estado / Story 9:16
                </button>
                <button
                  type="button"
                  className={format === 'post' ? 'btn' : 'btn btn-secondary'}
                  onClick={() => setFormat('post')}
                >
                  Post IG / FB 4:5
                </button>
                <button
                  type="button"
                  className={theme === 'dark' ? 'btn' : 'btn btn-secondary'}
                  onClick={() => setTheme('dark')}
                >
                  Negro y oro
                </button>
                <button
                  type="button"
                  className={theme === 'light' ? 'btn' : 'btn btn-secondary'}
                  onClick={() => setTheme('light')}
                >
                  Claro editorial
                </button>
              </div>
            </div>

            {propertyPhotos.length > 0 && (
              <div className="story-control-group">
                <div className="story-control-head">
                  <span className="story-control-label">
                    Fotos ({selectedMediaIds.length}/4{' '}
                    {selectedMediaIds.length >= 2 ? '· Collage' : '· Portada única'})
                  </span>
                  {propertyPhotos.length >= 2 && (
                    <div className="story-mini-actions">
                      <button type="button" className="story-link-btn" onClick={applySingleCover}>
                        1 foto
                      </button>
                      <button type="button" className="story-link-btn" onClick={applyAutoCollage}>
                        Collage ({Math.min(4, propertyPhotos.length)})
                      </button>
                    </div>
                  )}
                </div>
                <p className="field-hint">
                  Toca hasta 4 fotos: la #1 es la principal y las demás arman el collage.
                </p>
                <div className="story-photo-picker">
                  {propertyPhotos.map((photo, index) => {
                    const orderIdx = selectedMediaIds.indexOf(photo.id);
                    const isSelected = orderIdx >= 0;
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        className={`story-photo-thumb ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => togglePhoto(photo.id)}
                        aria-pressed={isSelected}
                        title={
                          isSelected
                            ? `Foto #${orderIdx + 1} seleccionada (toca para quitar)`
                            : `Agregar foto ${index + 1} al diseño`
                        }
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={resolveImageUrl(photo.url, 320)} alt="" loading="lazy" />
                        {isSelected && <span className="story-photo-order">{orderIdx + 1}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="story-control-group">
              <span className="story-control-label">Etiqueta de gancho</span>
              <div className="story-chip-row">
                {BADGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value || 'default'}
                    type="button"
                    className={badge === opt.value ? 'btn' : 'btn btn-secondary'}
                    onClick={() => setBadge(opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="story-control-group">
              <span className="story-control-label">Estrategia de conversión</span>
              <div className="story-toggle-list">
                <label className="story-toggle">
                  <input
                    type="checkbox"
                    checked={includeQr}
                    onChange={(event) => setIncludeQr(event.target.checked)}
                  />
                  <span>Incluir código QR (útil para imprimir o mostrar en pantalla)</span>
                </label>
                <label className="story-toggle">
                  <input
                    type="checkbox"
                    checked={hidePrice}
                    onChange={(event) => setHidePrice(event.target.checked)}
                  />
                  <span>Ocultar precio (&ldquo;Precio por WhatsApp&rdquo; para generar respuestas)</span>
                </label>
              </div>
            </div>

            <div className="story-control-group">
              <span className="story-control-label">Llamado a la acción (botón inferior)</span>
              <div className="story-chip-row">
                {CTA_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className={cta === preset.value ? 'btn' : 'btn btn-secondary'}
                    onClick={() => setCta(preset.value)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="story-control-group">
              <span className="story-control-label">Enlace corto clicable (WhatsApp / IG)</span>
              <div className="story-short-link-box">
                <code className="story-short-link-code" title={shortUrl}>
                  {shortDisplayUrl}
                </code>
                <button
                  type="button"
                  className="btn"
                  onClick={() => copyText(shortUrl, 'Enlace corto')}
                >
                  Copiar enlace
                </button>
              </div>
              <p className="field-hint">
                En Estados de WhatsApp: sube esta imagen (Estado 1) y pega el enlace en un Estado
                de texto (lápiz) para que salga la tarjeta clicable con foto. En Instagram Stories,
                pégalo en el Sticker de Enlace.
              </p>
            </div>

            <div className="story-control-group">
              <span className="story-control-label">Textos listos para pegar</span>
              <div className="story-chip-row">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => copyText(waCaption, 'Texto para WhatsApp')}
                >
                  Copy WhatsApp
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => copyText(igCaption, 'Copy para Instagram + hashtags')}
                >
                  Copy Instagram + hashtags
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => copyText(teaserCaption, 'Gancho de intriga (Historia 1)')}
                >
                  Gancho de intriga
                </button>
              </div>
            </div>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {feedback && <div className="alert alert-info">{feedback}</div>}

        <div className="story-modal-actions">
          <button
            type="button"
            className="btn"
            disabled={!imageBlob || isLoading || isSharing}
            onClick={handleShareOrDownload}
          >
            {isSharing ? 'Abriendo…' : 'Compartir en WhatsApp / IG'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!imageBlob || isLoading}
            onClick={() => imageBlob && triggerDownload(imageBlob)}
          >
            Descargar JPG
          </button>
        </div>
      </div>
    </div>
  );
}
