'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AdminGuard } from '../../components/AdminGuard';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { StoryCardModal } from '../../components/StoryCardModal';
import { deleteProperty, listAdminProperties, updatePropertyStatus } from '../../lib/api/properties';
import { ListingStatus, type Property } from '../../lib/api/types';
import { ApiError } from '../../lib/api/client';
import {
  formatPrice,
  listingStatusLabel,
  operationTypeLabel,
  propertyTypeLabel,
} from '../../lib/format';
import { buildPropertyPath } from '../../lib/propertyUrl';
import { useAppUi } from '../../components/AppUiProvider';

export default function AdminDashboardPage() {
  return (
    <AdminGuard>
      <AdminDashboard />
    </AdminGuard>
  );
}

function statusPillClass(status: ListingStatus): string {
  if (status === ListingStatus.PUBLISHED) return 'status-pill is-published';
  if (status === ListingStatus.PAUSED) return 'status-pill is-paused';
  return 'status-pill is-draft';
}

function AdminDashboard() {
  const { showToast } = useAppUi();
  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Property | null>(null);
  const [storyProperty, setStoryProperty] = useState<Property | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function reload() {
    setIsLoading(true);
    setError(null);
    return listAdminProperties()
      .then(setProperties)
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'No se pudo cargar el listado.');
      })
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    void reload();
  }, []);

  const metrics = useMemo(() => {
    const published = properties.filter((p) => p.listingStatus === ListingStatus.PUBLISHED).length;
    const paused = properties.filter((p) => p.listingStatus !== ListingStatus.PUBLISHED).length;
    const totalViews = properties.reduce((acc, p) => acc + (p.viewCount ?? 0), 0);
    const totalWa = properties.reduce((acc, p) => acc + (p.whatsappClickCount ?? 0), 0);
    return { published, paused, totalViews, totalWa };
  }, [properties]);

  async function handleStatus(id: string, listingStatus: ListingStatus) {
    setPendingId(id);
    setError(null);
    try {
      const updated = await updatePropertyStatus(id, listingStatus);
      setProperties((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showToast(
        listingStatus === ListingStatus.PUBLISHED ? 'Propiedad publicada.' : 'Propiedad pausada.',
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo actualizar el estado.');
    } finally {
      setPendingId(null);
    }
  }

  async function handleDelete() {
    if (!toDelete) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteProperty(toDelete.id);
      setProperties((prev) => prev.filter((item) => item.id !== toDelete.id));
      setToDelete(null);
      showToast('Propiedad eliminada.');
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'No se pudo eliminar la propiedad.');
    } finally {
      setIsDeleting(false);
    }
  }

  const toDeleteTitle = toDelete
    ? toDelete.title?.trim() || propertyTypeLabel(toDelete.type)
    : '';

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow" style={{ marginBottom: '0.2rem' }}>
            Gestión de cartera
          </p>
          <h1>Mis propiedades</h1>
        </div>
        <Link href="/admin/propiedades/nueva" className="btn btn-obsidian">
          + Nueva propiedad
        </Link>
      </div>

      {!isLoading && properties.length > 0 && (
        <div className="admin-kpi-grid" aria-label="Resumen de cartera">
          <div className="admin-kpi-card">
            <p className="admin-kpi-label">Publicadas</p>
            <p className="admin-kpi-value">{metrics.published}</p>
          </div>
          <div className="admin-kpi-card">
            <p className="admin-kpi-label">Pausadas / Borrador</p>
            <p className="admin-kpi-value">{metrics.paused}</p>
          </div>
          <div className="admin-kpi-card">
            <p className="admin-kpi-label">Visitas a fichas</p>
            <p className="admin-kpi-value">{metrics.totalViews}</p>
          </div>
          <div className="admin-kpi-card">
            <p className="admin-kpi-label">Clics WhatsApp</p>
            <p className="admin-kpi-value">{metrics.totalWa}</p>
          </div>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {isLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="skeleton" style={{ height: '76px' }} />
          <div className="skeleton" style={{ height: '76px' }} />
          <div className="skeleton" style={{ height: '76px' }} />
        </div>
      ) : properties.length === 0 ? (
        <div className="empty-state">Todavía no hay propiedades. Crea la primera.</div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Título</th>
                <th>Tipo</th>
                <th>Operación</th>
                <th>Precio</th>
                <th>Estado</th>
                <th>Interés</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {properties.map((property) => {
                const title = property.title?.trim() || propertyTypeLabel(property.type);
                const busy = pendingId === property.id;
                const views = property.viewCount ?? 0;
                const waClicks = property.whatsappClickCount ?? 0;
                return (
                  <tr key={property.id}>
                    <td className="admin-cell-title">
                      <Link href={buildPropertyPath(property)}>{title}</Link>
                    </td>
                    <td data-label="Tipo">{propertyTypeLabel(property.type)}</td>
                    <td data-label="Operación">{operationTypeLabel(property.operationType)}</td>
                    <td data-label="Precio">{formatPrice(property.price)}</td>
                    <td data-label="Estado">
                      <span className={statusPillClass(property.listingStatus)}>
                        {listingStatusLabel(property.listingStatus)}
                      </span>
                    </td>
                    <td data-label="Interés" className="admin-cell-metrics">
                      <span title="Visitas a la ficha">{views} vistas</span>
                      {' · '}
                      <span title="Clics a WhatsApp">{waClicks} WA</span>
                    </td>
                    <td className="admin-cell-actions">
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="btn btn-story-action"
                          disabled={busy}
                          onClick={() => setStoryProperty(property)}
                          title="Crear imagen 9:16 lista para Estado de WhatsApp o Story de Instagram"
                        >
                          <span className="btn-story-label">
                            <span>Estado</span>
                            <span>Story</span>
                          </span>
                        </button>
                        {property.listingStatus !== ListingStatus.PUBLISHED && (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            disabled={busy}
                            onClick={() => handleStatus(property.id, ListingStatus.PUBLISHED)}
                          >
                            Publicar
                          </button>
                        )}
                        {property.listingStatus === ListingStatus.PUBLISHED && (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            disabled={busy}
                            onClick={() => handleStatus(property.id, ListingStatus.PAUSED)}
                          >
                            Pausar
                          </button>
                        )}
                        <Link
                          href={`/admin/propiedades/${property.id}/editar`}
                          className="btn btn-secondary"
                        >
                          Editar
                        </Link>
                        <button
                          type="button"
                          className="btn btn-danger"
                          disabled={busy}
                          onClick={() => {
                            setDeleteError(null);
                            setToDelete(property);
                          }}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <StoryCardModal property={storyProperty} onClose={() => setStoryProperty(null)} />

      <ConfirmDialog
        open={toDelete !== null}
        title="¿Eliminar esta propiedad?"
        busy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      >
        <p>
          Se borrará <strong>{toDeleteTitle}</strong> con todas sus fotos y videos. Esta acción no se
          puede deshacer.
        </p>
        {deleteError && <div className="alert alert-error">{deleteError}</div>}
      </ConfirmDialog>
    </main>
  );
}
