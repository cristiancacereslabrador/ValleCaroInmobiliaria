'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { getNearbyServices } from '../lib/api/nearbyServices';
import type { NearbyPlace, NearbyServicesResult } from '../lib/api/nearbyServices';
import { IconMarket, IconSchool, IconTransit } from './Icons';

interface NearbyServicesSectionProps {
  propertyId: string;
}

function formatDistance(distanceMeters: number): string {
  if (distanceMeters >= 1000) {
    return `${(distanceMeters / 1000).toFixed(1)} km`;
  }
  return `${distanceMeters} m`;
}

function CategoryCard({
  title,
  icon,
  places,
}: {
  title: string;
  icon: ReactNode;
  places: NearbyPlace[];
}) {
  return (
    <div className="nearby-category-card">
      <div className="nearby-category-head">
        <span className="nearby-category-icon">{icon}</span>
        <span>{title}</span>
      </div>
      {places.length === 0 ? (
        <p className="spinner-text" style={{ margin: 0 }}>
          Sin resultados en el radio cercano
        </p>
      ) : (
        <ul className="nearby-services-list">
          {places.map((place) => (
            <li key={`${place.name}-${place.distanceMeters}`}>
              <span>{place.name}</span>
              <span className="nearby-distance-pill">{formatDistance(place.distanceMeters)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function NearbyServicesSection({ propertyId }: NearbyServicesSectionProps) {
  const [result, setResult] = useState<NearbyServicesResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);

    getNearbyServices(propertyId)
      .then((data) => {
        if (!cancelled) setResult(data);
      })
      .catch(() => {
        if (!cancelled) setResult({ available: false, reason: 'service-unavailable' });
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [propertyId]);

  return (
    <div className="section">
      <h2>Entorno cercano</h2>

      {isLoading && <div className="skeleton" style={{ height: '120px' }} />}

      {!isLoading && result?.available && (
        <div className="nearby-cards-grid">
          <CategoryCard
            title="Colegios"
            icon={<IconSchool size={17} />}
            places={result.categories.schools}
          />
          <CategoryCard
            title="Transporte"
            icon={<IconTransit size={17} />}
            places={result.categories.transitStops}
          />
          <CategoryCard
            title="Supermercados"
            icon={<IconMarket size={17} />}
            places={result.categories.supermarkets}
          />
        </div>
      )}

      {!isLoading && result && !result.available && (
        <p className="soft-empty-notice">
          {result.reason === 'no-coordinates'
            ? 'Esta propiedad aún no tiene coordenadas exactas para calcular puntos de interés cercanos.'
            : 'La información de entorno no está disponible temporalmente.'}
        </p>
      )}
    </div>
  );
}
