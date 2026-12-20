'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AdminGuard } from '../../../components/AdminGuard';
import { listAdminLeads, updateLeadStatus } from '../../../lib/api/leads';
import type { LeadOrigin, LeadStatus, PropertyLead } from '../../../lib/api/types';
import { ApiError } from '../../../lib/api/client';
import { buildWhatsAppLink, propertyTypeLabel } from '../../../lib/format';
import { useAppUi } from '../../../components/AppUiProvider';
import { IconWhatsApp } from '../../../components/Icons';

const STATUS_OPTIONS: LeadStatus[] = ['nuevo', 'contactado', 'visita', 'cerrado'];

const ORIGIN_LABELS: Record<LeadOrigin, string> = {
  web: 'Web',
  whatsapp: 'WhatsApp',
  valuation: 'Avalúo',
  sell_form: 'Quiero vender',
};

const INTENT_LABELS: Record<string, string> = {
  buy: 'Comprar',
  rent: 'Alquilar',
  sell: 'Vender',
  visit: 'Visita',
};

export default function AdminLeadsPage() {
  return (
    <AdminGuard>
      <LeadsInbox />
    </AdminGuard>
  );
}

function LeadsInbox() {
  const { showToast } = useAppUi();
  const [leads, setLeads] = useState<PropertyLead[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | LeadStatus>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listAdminLeads()
      .then((data) => {
        if (!cancelled) setLeads(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'No se pudieron cargar las solicitudes.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: leads.length };
    for (const status of STATUS_OPTIONS) {
      map[status] = leads.filter((l) => l.status === status).length;
    }
    return map;
  }, [leads]);

  const filteredLeads = useMemo(
    () => (statusFilter === 'all' ? leads : leads.filter((lead) => lead.status === statusFilter)),
    [leads, statusFilter],
  );

  async function handleStatusChange(id: string, status: LeadStatus) {
    try {
      const updated = await updateLeadStatus(id, status);
      setLeads((prev) => prev.map((lead) => (lead.id === id ? { ...lead, ...updated } : lead)));
      showToast(`Estado actualizado a "${status}".`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo actualizar el estado.');
    }
  }

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow" style={{ marginBottom: '0.2rem' }}>
            Bandeja comercial
          </p>
          <h1>Solicitudes de clientes</h1>
        </div>
      </div>

      {!isLoading && leads.length > 0 && (
        <div className="admin-filter-tabs" role="tablist" aria-label="Filtrar solicitudes por estado">
          <button
            type="button"
            className={`quick-chip${statusFilter === 'all' ? ' is-active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            Todas ({counts.all})
          </button>
          {STATUS_OPTIONS.map((status) => (
            <button
              key={status}
              type="button"
              className={`quick-chip${statusFilter === status ? ' is-active' : ''}`}
              onClick={() => setStatusFilter(status)}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)} ({counts[status] ?? 0})
            </button>
          ))}
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {isLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="skeleton" style={{ height: '76px' }} />
          <div className="skeleton" style={{ height: '76px' }} />
        </div>
      ) : filteredLeads.length === 0 ? (
        <div className="empty-state">
          {leads.length === 0
            ? 'Todavía no hay mensajes de interesados.'
            : 'No hay solicitudes en este estado.'}
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Origen</th>
                <th>Estado</th>
                <th>Propiedad</th>
                <th>Nombre</th>
                <th>Contacto</th>
                <th>Mensaje</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeads.map((lead) => {
                const propertyLabel =
                  lead.property?.title?.trim() ||
                  (lead.property ? propertyTypeLabel(lead.property.type) : null);
                const contact = [lead.email, lead.phone].filter(Boolean).join(' · ') || '—';
                const phoneDigits = lead.phone?.replace(/\D/g, '') ?? '';
                const waReplyHref =
                  phoneDigits.length >= 7
                    ? buildWhatsAppLink(
                        phoneDigits,
                        `Hola ${lead.name}, recibí tu solicitud${
                          propertyLabel ? ` sobre "${propertyLabel}"` : ''
                        }. ¿Cómo puedo ayudarte?`,
                      )
                    : null;

                return (
                  <tr key={lead.id}>
                    <td data-label="Fecha">{new Date(lead.createdAt).toLocaleString('es-VE')}</td>
                    <td data-label="Origen">
                      <span className={`lead-origin lead-origin-${lead.origin}`}>
                        {ORIGIN_LABELS[lead.origin] ?? lead.origin}
                      </span>
                      {lead.intent && (
                        <span className="lead-intent">
                          {INTENT_LABELS[lead.intent] ?? lead.intent}
                        </span>
                      )}
                    </td>
                    <td data-label="Estado">
                      <select
                        className={`lead-status lead-status-${lead.status}`}
                        value={lead.status}
                        onChange={(event) =>
                          handleStatusChange(lead.id, event.target.value as LeadStatus)
                        }
                        aria-label={`Estado de ${lead.name}`}
                      >
                        {STATUS_OPTIONS.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td data-label="Propiedad">
                      {lead.propertyId && propertyLabel ? (
                        <Link href={`/properties/${lead.propertyId}`}>{propertyLabel}</Link>
                      ) : (
                        '—'
                      )}
                      {lead.visitAt && (
                        <div className="lead-visit">
                          Visita: {new Date(lead.visitAt).toLocaleString('es-VE')}
                        </div>
                      )}
                    </td>
                    <td className="admin-cell-title">{lead.name}</td>
                    <td data-label="Contacto">
                      <div>{contact}</div>
                      {waReplyHref && (
                        <a
                          href={waReplyHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="lead-wa-reply"
                        >
                          <IconWhatsApp size={13} />
                          Responder WA
                        </a>
                      )}
                    </td>
                    <td data-label="Mensaje">{lead.message}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
