'use client';

import { GoogleMap, Marker } from '@react-google-maps/api';
import { getGoogleMapsApiKey } from '../lib/config';
import { useGoogleMapsLoader } from '../lib/googleMaps';
import { MapPlaceholder, MapUnavailableNotice } from './MapStatusNotice';

interface PropertyMapProps {
  latitude: string | null;
  longitude: string | null;
}

function buildGoogleMapsExternalUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;
}

/**
 * Mapa de detalle de una propiedad (tasks.md 9.1): marcador centrado en sus
 * coordenadas + enlace directo para abrir en Google Maps (util en moviles o
 * conexiones donde Maps JS tarda en cargar), o ausencia total del componente
 * si la propiedad no tiene coordenadas asignadas.
 */
export function PropertyMap({ latitude, longitude }: PropertyMapProps) {
  if (!latitude || !longitude) {
    return null;
  }

  const lat = Number(latitude);
  const lng = Number(longitude);

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return null;
  }

  const apiKey = getGoogleMapsApiKey();
  const externalUrl = buildGoogleMapsExternalUrl(lat, lng);

  return (
    <section className="section section-flush detail-map-section">
      <div className="detail-map-header">
        <h2>Ubicación</h2>
        <a
          href={externalUrl}
          target="_blank"
          rel="noreferrer"
          className="btn btn-secondary detail-map-link"
        >
          Abrir en Google Maps
        </a>
      </div>
      <div className="detail-map-wrapper">
        {!apiKey ? (
          <MapUnavailableNotice reason="missingKey" />
        ) : (
          <PropertyMapLoaded lat={lat} lng={lng} apiKey={apiKey} />
        )}
      </div>
    </section>
  );
}

function PropertyMapLoaded({ lat, lng, apiKey }: { lat: number; lng: number; apiKey: string }) {
  const { isLoaded, hasError } = useGoogleMapsLoader(apiKey);

  if (hasError) {
    return <MapUnavailableNotice reason="error" />;
  }

  if (!isLoaded) {
    return <MapPlaceholder />;
  }

  const position = { lat, lng };

  return (
    <GoogleMap mapContainerClassName="map-container" center={position} zoom={15}>
      <Marker position={position} />
    </GoogleMap>
  );
}
