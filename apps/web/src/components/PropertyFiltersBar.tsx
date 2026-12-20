'use client';

import { useState } from 'react';
import { OperationType, PropertyType, type PropertyFilters } from '../lib/api/types';
import { propertyTypeLabel } from '../lib/format';
import { IconSliders } from './Icons';

interface PropertyFiltersBarProps {
  filters: PropertyFilters;
  onChange: (filters: PropertyFilters) => void;
  onSearchAction?: () => void;
}

type TriStateField = 'hasElevator' | 'groundFloor' | 'needsRenovation';

function TriStateFilterSelect({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: boolean | undefined;
  onChange: (value: boolean | undefined) => void;
}) {
  const stringValue = value === undefined ? '' : String(value);

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={stringValue}
        onChange={(event) => {
          const raw = event.target.value;
          onChange(raw === '' ? undefined : raw === 'true');
        }}
      >
        <option value="">Sin especificar</option>
        <option value="true">Sí</option>
        <option value="false">No</option>
      </select>
    </div>
  );
}

export function PropertyFiltersBar({ filters, onChange, onSearchAction }: PropertyFiltersBarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const activeCount = [
    filters.type,
    filters.minPrice,
    filters.maxPrice,
    filters.minBedrooms,
    filters.municipality,
    filters.state,
    filters.hasElevator,
    filters.groundFloor,
    filters.needsRenovation,
  ].filter((value) => value !== undefined).length;

  const hasAnyFilter = Boolean(
    activeCount > 0 || filters.operationType || filters.urbanization?.trim(),
  );

  function setTriState(field: TriStateField, value: boolean | undefined) {
    onChange({ ...filters, [field]: value });
  }

  return (
    <div className="filters-bar">
      <div className="op-pills" role="group" aria-label="Tipo de operación">
        <button
          type="button"
          className={!filters.operationType ? 'is-on' : ''}
          onClick={() => onChange({ ...filters, operationType: undefined })}
        >
          Todas
        </button>
        <button
          type="button"
          className={filters.operationType === OperationType.SALE ? 'is-on' : ''}
          onClick={() => onChange({ ...filters, operationType: OperationType.SALE })}
        >
          Comprar
        </button>
        <button
          type="button"
          className={filters.operationType === OperationType.RENT ? 'is-on' : ''}
          onClick={() => onChange({ ...filters, operationType: OperationType.RENT })}
        >
          Alquilar
        </button>
      </div>

      <div className="filters-primary-row">
        <div className="field field-search">
          <label htmlFor="filter-urbanization">Zona o urbanización</label>
          <input
            id="filter-urbanization"
            type="search"
            enterKeyHint="search"
            placeholder="Pirineos, Barrio Obrero, Las Lomas…"
            value={filters.urbanization ?? ''}
            onChange={(event) =>
              onChange({
                ...filters,
                urbanization: event.target.value.trim() === '' ? undefined : event.target.value,
              })
            }
          />
        </div>

        <button
          type="button"
          className="btn filters-sheet-toggle"
          aria-expanded={sheetOpen}
          onClick={() => setSheetOpen(true)}
        >
          <IconSliders size={16} />
          Filtros{activeCount > 0 ? ` · ${activeCount}` : ''}
        </button>

        {sheetOpen && (
          <div
            className="filters-sheet-backdrop"
            onClick={() => setSheetOpen(false)}
            aria-hidden="true"
          />
        )}

        <div className={`filters-more${sheetOpen ? ' is-open' : ''}`}>
          <div className="filters-sheet-head">
            <span>Filtros de búsqueda</span>
            <button type="button" className="btn btn-ghost" onClick={() => setSheetOpen(false)}>
              Cerrar
            </button>
          </div>

          <div className="field">
            <label htmlFor="filter-type">Tipo de inmueble</label>
            <select
              id="filter-type"
              value={filters.type ?? ''}
              onChange={(event) =>
                onChange({
                  ...filters,
                  type: event.target.value ? (event.target.value as PropertyType) : undefined,
                })
              }
            >
              <option value="">Todos los tipos</option>
              {Object.values(PropertyType).map((type) => (
                <option key={type} value={type}>
                  {propertyTypeLabel(type)}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-max-price">Presupuesto máx. (USD)</label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="Cualquier precio"
              value={filters.maxPrice ?? ''}
              onChange={(event) =>
                onChange({
                  ...filters,
                  maxPrice: event.target.value === '' ? undefined : Number(event.target.value),
                })
              }
            />
          </div>

          <div className="field">
            <label htmlFor="filter-min-bedrooms">Habitaciones</label>
            <select
              id="filter-min-bedrooms"
              value={filters.minBedrooms ?? ''}
              onChange={(event) =>
                onChange({
                  ...filters,
                  minBedrooms: event.target.value === '' ? undefined : Number(event.target.value),
                })
              }
            >
              <option value="">Cualquiera</option>
              <option value="1">1+ hab.</option>
              <option value="2">2+ hab.</option>
              <option value="3">3+ hab.</option>
              <option value="4">4+ hab.</option>
            </select>
          </div>

          <div className="filters-bar-actions">
            <span className="filters-actions-label" aria-hidden="true">
              Acciones
            </span>
            <div className="filters-bar-actions-row">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowAdvanced((open) => !open)}
              >
                <IconSliders size={15} />
                {showAdvanced ? 'Menos' : 'Más filtros'}
              </button>
              {hasAnyFilter ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => onChange({ area: filters.area })}
                >
                  Limpiar
                </button>
              ) : onSearchAction ? (
                <button type="button" className="btn btn-obsidian" onClick={onSearchAction}>
                  Explorar
                </button>
              ) : null}
            </div>
          </div>

          {(showAdvanced || sheetOpen) && (
            <div className="filters-advanced-drawer" style={{ gridColumn: '1 / -1' }}>
              <div className="field">
                <label htmlFor="filter-min-price">Precio mínimo (USD)</label>
                <input
                  id="filter-min-price"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  placeholder="Desde $"
                  value={filters.minPrice ?? ''}
                  onChange={(event) =>
                    onChange({
                      ...filters,
                      minPrice: event.target.value === '' ? undefined : Number(event.target.value),
                    })
                  }
                />
              </div>

              <div className="field">
                <label htmlFor="filter-municipality">Municipio</label>
                <input
                  id="filter-municipality"
                  type="text"
                  placeholder="San Cristóbal"
                  value={filters.municipality ?? ''}
                  onChange={(event) =>
                    onChange({
                      ...filters,
                      municipality: event.target.value.trim() === '' ? undefined : event.target.value,
                    })
                  }
                />
              </div>

              <div className="field">
                <label htmlFor="filter-state">Estado</label>
                <input
                  id="filter-state"
                  type="text"
                  placeholder="Táchira"
                  value={filters.state ?? ''}
                  onChange={(event) =>
                    onChange({
                      ...filters,
                      state: event.target.value.trim() === '' ? undefined : event.target.value,
                    })
                  }
                />
              </div>

              <TriStateFilterSelect
                id="filter-has-elevator"
                label="Ascensor"
                value={filters.hasElevator}
                onChange={(value) => setTriState('hasElevator', value)}
              />

              <TriStateFilterSelect
                id="filter-ground-floor"
                label="Planta baja / PB"
                value={filters.groundFloor}
                onChange={(value) => setTriState('groundFloor', value)}
              />

              <TriStateFilterSelect
                id="filter-needs-renovation"
                label="Necesita remodelación"
                value={filters.needsRenovation}
                onChange={(value) => setTriState('needsRenovation', value)}
              />
            </div>
          )}

          <div className="filters-sheet-foot">
            <button type="button" className="btn btn-obsidian" onClick={() => setSheetOpen(false)}>
              Ver propiedades
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
