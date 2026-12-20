'use client';

import { useState } from 'react';
import { createSavedSearchAlert } from '../lib/api/savedSearchAlerts';
import { ApiError } from '../lib/api/client';
import type { PropertyFilters } from '../lib/api/types';
import { useAppUi } from './AppUiProvider';

interface SaveSearchAlertFormProps {
  filters: PropertyFilters;
}

export function SaveSearchAlertForm({ filters }: SaveSearchAlertFormProps) {
  const { showToast } = useAppUi();
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await createSavedSearchAlert(email, filters);
      setSuccess(true);
      setEmail('');
      showToast('Revisa tu correo para confirmar la alerta.');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo guardar la alerta. Inténtalo de nuevo.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="section save-search-alert">
        <div className="alert alert-info">
          Revisa tu email para confirmar la alerta. Empezará a avisarte en cuanto confirmes el
          enlace recibido.
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => setSuccess(false)}>
          Crear otra alerta
        </button>
      </div>
    );
  }

  return (
    <div className="section save-search-alert">
      <p className="spinner-text" style={{ marginTop: 0 }}>
        Guarda tu búsqueda actual con los filtros activos y te avisamos por correo cuando entre un
        inmueble nuevo o baje de precio.
      </p>
      <form className="save-search-alert-form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="alert-email">Correo electrónico</label>
          <input
            id="alert-email"
            type="email"
            required
            placeholder="tu@correo.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="filters-bar-actions">
          <span className="filters-actions-label" aria-hidden="true">
            Acciones
          </span>
          <div className="filters-bar-actions-row">
            <button type="submit" className="btn btn-obsidian" disabled={isSubmitting}>
              {isSubmitting ? 'Guardando…' : 'Crear alerta'}
            </button>
          </div>
        </div>
      </form>
      {error && <div className="alert alert-error">{error}</div>}
    </div>
  );
}
