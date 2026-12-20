'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useAppUi } from './AppUiProvider';
import { buildWhatsAppLink } from '../lib/format';
import { IconArrowRight, IconBookmark, IconClose, IconShare, IconWhatsApp } from './Icons';

export function SavedListsDrawer() {
  const {
    savedLists,
    isListsDrawerOpen,
    closeListsDrawer,
    showToast,
    whatsappDigits,
    businessName,
  } = useAppUi();

  useEffect(() => {
    if (!isListsDrawerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeListsDrawer();
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('has-sheet-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('has-sheet-open');
    };
  }, [isListsDrawerOpen, closeListsDrawer]);

  if (!isListsDrawerOpen) return null;

  async function handleCopyShare(shareToken: string, name: string) {
    const url = `${window.location.origin}/lists/shared/${shareToken}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Enlace de "${name}" copiado.`);
    } catch {
      showToast('No se pudo copiar automáticamente.', 'error');
    }
  }

  return (
    <>
      <div className="drawer-backdrop" onClick={closeListsDrawer} aria-hidden="true" />
      <aside className="side-drawer" role="dialog" aria-modal="true" aria-label="Mis listas guardadas">
        <div className="side-drawer-head">
          <div>
            <p className="eyebrow" style={{ marginBottom: '0.15rem' }}>
              Tu selección
            </p>
            <h2>Mis listas guardadas</h2>
          </div>
          <button
            type="button"
            className="btn-icon-circle"
            aria-label="Cerrar"
            onClick={closeListsDrawer}
          >
            <IconClose size={18} />
          </button>
        </div>

        <div className="side-drawer-body">
          {savedLists.length === 0 ? (
            <div className="empty-state">
              <div style={{ marginBottom: '0.6rem', color: 'var(--color-accent)' }}>
                <IconBookmark size={28} />
              </div>
              <p style={{ margin: '0 0 0.4rem', fontWeight: 600, color: 'var(--color-text)' }}>
                Aún no tienes propiedades guardadas
              </p>
              <p style={{ margin: 0, fontSize: '0.88rem' }}>
                Toca el corazón en cualquier propiedad del catálogo para crear tu lista favorita y
                compartirla por WhatsApp.
              </p>
            </div>
          ) : (
            savedLists.map((list) => {
              const shareUrl =
                typeof window !== 'undefined'
                  ? `${window.location.origin}/lists/shared/${list.shareToken}`
                  : `/lists/shared/${list.shareToken}`;
              const waHref = whatsappDigits
                ? buildWhatsAppLink(
                    whatsappDigits,
                    `Hola ${businessName}, armé mi lista de propiedades favoritas "${list.name}": ${shareUrl}`,
                  )
                : '';

              return (
                <div key={list.managementToken} className="saved-drawer-item">
                  <p className="saved-drawer-item-title">{list.name}</p>
                  <div className="saved-drawer-item-actions">
                    <Link
                      href={`/lists/${list.managementToken}`}
                      className="btn btn-obsidian"
                      onClick={closeListsDrawer}
                    >
                      Abrir lista
                      <IconArrowRight size={14} />
                    </Link>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => void handleCopyShare(list.shareToken, list.name)}
                    >
                      <IconShare size={14} />
                      Copiar enlace
                    </button>
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-whatsapp"
                      >
                        <IconWhatsApp size={14} />
                        Enviar al asesor
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}
