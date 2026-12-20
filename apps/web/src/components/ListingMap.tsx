'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { GoogleMap, InfoWindow, Marker, Polygon, Polyline } from '@react-google-maps/api';
import { getGoogleMapsApiKey, resolveImageUrl } from '../lib/config';
import { useGoogleMapsLoader } from '../lib/googleMaps';
import { MapPlaceholder, MapUnavailableNotice } from './MapStatusNotice';
import type { AreaVertex, Property } from '../lib/api/types';
import {
  formatListingPrice,
  formatSurface,
  propertyTypeLabel,
} from '../lib/format';
import { buildPropertyPath } from '../lib/propertyUrl';
import { SAN_CRISTOBAL_CENTER, SAN_CRISTOBAL_ZOOM } from '../lib/geo';

interface GeolocatedProperty extends Property {
  latitude: string;
  longitude: string;
}

function isGeolocated(property: Property): property is GeolocatedProperty {
  return property.latitude !== null && property.longitude !== null;
}

const DEFAULT_CENTER = SAN_CRISTOBAL_CENTER;
const DEFAULT_ZOOM = SAN_CRISTOBAL_ZOOM;

const POLYGON_OPTIONS: google.maps.PolygonOptions = {
  fillColor: '#beaf87',
  fillOpacity: 0.22,
  strokeColor: '#7a6845',
  strokeWeight: 2,
  clickable: false,
  editable: false,
};

const EDITORIAL_MAP_STYLES: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#f5f2eb' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#4c4942' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#f8f6f1' }] },
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#dfe8da' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#f0ece2' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#e5dcc8' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#d4e2ea' }] },
];

function shortPriceLabel(price: string | number | null | undefined): string {
  if (price === null || price === undefined) return '•';
  const n = typeof price === 'string' ? Number(price) : price;
  if (Number.isNaN(n)) return '•';
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${Math.round(n)}`;
}

interface ListingMapProps {
  properties: Property[];
  area: AreaVertex[] | undefined;
  onAreaChange: (area: AreaVertex[] | undefined) => void;
  defaultCenter?: { lat: number; lng: number };
  defaultZoom?: number;
  highlightedId?: string | null;
  onSelectProperty?: (id: string | null) => void;
}

export function ListingMap({
  properties,
  area,
  onAreaChange,
  defaultCenter = DEFAULT_CENTER,
  defaultZoom = DEFAULT_ZOOM,
  highlightedId = null,
  onSelectProperty,
}: ListingMapProps) {
  const geolocated = useMemo(() => properties.filter(isGeolocated), [properties]);
  const apiKey = getGoogleMapsApiKey();

  if (!apiKey) {
    return (
      <div className="listing-map-wrapper">
        <MapUnavailableNotice reason="missingKey" />
      </div>
    );
  }

  return (
    <div className="listing-map-wrapper">
      <ListingMapLoaded
        properties={geolocated}
        apiKey={apiKey}
        area={area}
        onAreaChange={onAreaChange}
        defaultCenter={defaultCenter}
        defaultZoom={defaultZoom}
        highlightedId={highlightedId}
        onSelectProperty={onSelectProperty}
      />
    </div>
  );
}

function ListingMapLoaded({
  properties,
  apiKey,
  area,
  onAreaChange,
  defaultCenter,
  defaultZoom,
  highlightedId,
  onSelectProperty,
}: {
  properties: GeolocatedProperty[];
  apiKey: string;
  area: AreaVertex[] | undefined;
  onAreaChange: (area: AreaVertex[] | undefined) => void;
  defaultCenter: { lat: number; lng: number };
  defaultZoom: number;
  highlightedId: string | null;
  onSelectProperty?: (id: string | null) => void;
}) {
  const { isLoaded, hasError } = useGoogleMapsLoader(apiKey);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [draftPath, setDraftPath] = useState<AreaVertex[]>([]);

  const onMapLoad = useCallback(
    (map: google.maps.Map) => {
      if (properties.length > 1) {
        const bounds = new google.maps.LatLngBounds();
        properties.forEach((property) => {
          bounds.extend({ lat: Number(property.latitude), lng: Number(property.longitude) });
        });
        map.fitBounds(bounds);
      }
    },
    [properties],
  );

  useEffect(() => {
    if (area === undefined) {
      setDraftPath([]);
      setIsDrawing(false);
    }
  }, [area]);

  const completePolygon = useCallback(
    (vertices: AreaVertex[]) => {
      if (vertices.length < 3) return;
      setIsDrawing(false);
      setDraftPath([]);
      onAreaChange(vertices);
    },
    [onAreaChange],
  );

  const handleMapClick = useCallback(
    (event: google.maps.MapMouseEvent) => {
      if (!isDrawing || !event.latLng) return;
      const point: AreaVertex = { lat: event.latLng.lat(), lng: event.latLng.lng() };
      setDraftPath((current) => [...current, point]);
    },
    [isDrawing],
  );

  const handleMapDblClick = useCallback(
    (event: google.maps.MapMouseEvent) => {
      if (!isDrawing) return;
      event.stop();
      completePolygon(draftPath);
    },
    [completePolygon, draftPath, isDrawing],
  );

  function handleClearArea() {
    setDraftPath([]);
    setIsDrawing(false);
    onAreaChange(undefined);
  }

  if (hasError) {
    return <MapUnavailableNotice reason="error" />;
  }

  if (!isLoaded) {
    return <MapPlaceholder />;
  }

  const center =
    properties.length > 0
      ? { lat: Number(properties[0].latitude), lng: Number(properties[0].longitude) }
      : defaultCenter;
  const zoom = properties.length > 0 ? 12 : defaultZoom;
  const selected = properties.find((property) => property.id === selectedId) ?? null;

  return (
    <>
      <div className="map-drawing-controls">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setDraftPath([]);
            setIsDrawing(true);
          }}
          disabled={isDrawing}
        >
          Dibujar área
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => completePolygon(draftPath)}
          disabled={!isDrawing || draftPath.length < 3}
        >
          Cerrar área
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={handleClearArea}
          disabled={!area && !isDrawing && draftPath.length === 0}
        >
          Limpiar
        </button>
        {isDrawing && (
          <span className="map-drawing-hint">
            Haz clic en el mapa para marcar 3+ vértices y pulsa Cerrar área.
          </span>
        )}
      </div>

      <GoogleMap
        mapContainerClassName="map-container"
        center={center}
        zoom={zoom}
        onLoad={onMapLoad}
        onClick={handleMapClick}
        onDblClick={handleMapDblClick}
        options={{
          disableDoubleClickZoom: isDrawing,
          styles: EDITORIAL_MAP_STYLES,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        }}
      >
        {area && area.length >= 3 ? <Polygon paths={area} options={POLYGON_OPTIONS} /> : null}
        {draftPath.length > 0 ? (
          <Polyline
            path={draftPath}
            options={{
              strokeColor: '#7a6845',
              strokeWeight: 2,
              clickable: false,
            }}
          />
        ) : null}

        {properties.map((property) => {
          const isHot = highlightedId === property.id || selectedId === property.id;
          return (
            <Marker
              key={property.id}
              position={{ lat: Number(property.latitude), lng: Number(property.longitude) }}
              zIndex={isHot ? 999 : 1}
              label={{
                text: shortPriceLabel(property.price),
                color: isHot ? '#111110' : '#faf6ee',
                fontSize: '11px',
                fontWeight: '700',
              }}
              icon={{
                path: 'M -24 -12 H 24 A 12 12 0 0 1 24 12 H -24 A 12 12 0 0 1 -24 -12 Z',
                fillColor: isHot ? '#beaf87' : '#111110',
                fillOpacity: 1,
                strokeColor: isHot ? '#111110' : '#beaf87',
                strokeWeight: 1.5,
                scale: isHot ? 1.1 : 1,
              }}
              onClick={() => {
                setSelectedId(property.id);
                onSelectProperty?.(property.id);
              }}
            />
          );
        })}

        {selected && (
          <InfoWindow
            position={{ lat: Number(selected.latitude), lng: Number(selected.longitude) }}
            onCloseClick={() => {
              setSelectedId(null);
              onSelectProperty?.(null);
            }}
          >
            <div className="map-info-card">
              {selected.coverPhotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={resolveImageUrl(selected.coverPhotoUrl, 320)} alt="" />
              ) : null}
              <p className="map-info-price">
                {formatListingPrice(selected.price, selected.operationType)}
              </p>
              <h3>{selected.title?.trim() || propertyTypeLabel(selected.type)}</h3>
              <p className="map-info-meta">
                {[
                  selected.surfaceM2 ? formatSurface(selected.surfaceM2) : null,
                  selected.bedrooms !== null ? `${selected.bedrooms} hab.` : null,
                  selected.bathrooms !== null ? `${selected.bathrooms} baños` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <Link href={buildPropertyPath(selected)} className="map-info-cta">
                Ver propiedad →
              </Link>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </>
  );
}
