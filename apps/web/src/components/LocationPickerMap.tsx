'use client';

import { useCallback, useMemo } from 'react';
import { GoogleMap, Marker } from '@react-google-maps/api';
import { getGoogleMapsApiKey } from '../lib/config';
import { useGoogleMapsLoader } from '../lib/googleMaps';
import { SAN_CRISTOBAL_CENTER, SAN_CRISTOBAL_ZOOM } from '../lib/geo';
import { MapPlaceholder, MapUnavailableNotice } from './MapStatusNotice';

interface LocationPickerMapProps {
  latitude: string;
  longitude: string;
  onChange: (coords: { latitude: string; longitude: string }) => void;
}

function parseCoords(latitude: string, longitude: string): { lat: number; lng: number } | null {
  if (!latitude.trim() || !longitude.trim()) return null;
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

/**
 * Selector interactivo de pin en el mapa para el formulario de /admin:
 * permite a la asesora tocar el punto exacto del inmueble (o arrastrar el
 * marcador) para guardar latitud/longitud sin buscar coordenadas a mano.
 */
export function LocationPickerMap({ latitude, longitude, onChange }: LocationPickerMapProps) {
  const apiKey = getGoogleMapsApiKey();
  const markerPosition = useMemo(() => parseCoords(latitude, longitude), [latitude, longitude]);

  if (!apiKey) {
    return null;
  }

  return (
    <div className="location-picker">
      <div className="location-picker-header">
        <div>
          <strong>Ubicación en el mapa</strong>
          <p className="location-picker-hint">
            Toca el mapa (o arrastra el marcador) para fijar el pin exacto. Si lo dejas vacío, se
            calcula automáticamente desde la dirección.
          </p>
        </div>
        {markerPosition && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onChange({ latitude: '', longitude: '' })}
          >
            Quitar pin
          </button>
        )}
      </div>
      <div className="location-picker-map">
        <LocationPickerMapLoaded
          apiKey={apiKey}
          markerPosition={markerPosition}
          onChange={onChange}
        />
      </div>
    </div>
  );
}

function LocationPickerMapLoaded({
  apiKey,
  markerPosition,
  onChange,
}: {
  apiKey: string;
  markerPosition: { lat: number; lng: number } | null;
  onChange: (coords: { latitude: string; longitude: string }) => void;
}) {
  const { isLoaded, hasError } = useGoogleMapsLoader(apiKey);

  const handleSelect = useCallback(
    (event: google.maps.MapMouseEvent) => {
      if (!event.latLng) return;
      onChange({
        latitude: event.latLng.lat().toFixed(6),
        longitude: event.latLng.lng().toFixed(6),
      });
    },
    [onChange],
  );

  if (hasError) {
    return <MapUnavailableNotice reason="error" />;
  }

  if (!isLoaded) {
    return <MapPlaceholder />;
  }

  const center = markerPosition ?? SAN_CRISTOBAL_CENTER;
  const zoom = markerPosition ? 15 : SAN_CRISTOBAL_ZOOM;

  return (
    <GoogleMap
      mapContainerClassName="map-container"
      center={center}
      zoom={zoom}
      onClick={handleSelect}
      options={{ streetViewControl: false, mapTypeControl: true }}
    >
      {markerPosition && (
        <Marker position={markerPosition} draggable onDragEnd={handleSelect} />
      )}
    </GoogleMap>
  );
}
