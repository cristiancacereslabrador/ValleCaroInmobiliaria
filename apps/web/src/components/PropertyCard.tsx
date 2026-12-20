'use client';

import Link from 'next/link';
import { MediaType, OperationType, type Property } from '../lib/api/types';
import {
  formatListingPrice,
  formatPricePerM2,
  formatPropertyLocation,
  formatSurface,
  PROPERTY_AMENITY_FIELDS,
  propertyTypeLabel,
} from '../lib/format';
import { imageSrcSet, resolveImageUrl, type ImageWidth } from '../lib/config';
import { buildPropertyPath } from '../lib/propertyUrl';
import { SaveToListButton } from './SaveToListButton';
import { PhotoCarousel } from './PhotoCarousel';
import { useAppUi } from './AppUiProvider';
import {
  Icon360,
  IconArea,
  IconBath,
  IconBed,
  IconCar,
  IconCompare,
  IconPin,
  IconPlay,
} from './Icons';

const CARD_WIDTHS: ImageWidth[] = [320, 640, 1080];

export function PropertyCard({
  property,
  commuteDurationMinutes,
  highlighted = false,
  onHover,
}: {
  property: Property;
  commuteDurationMinutes?: number;
  highlighted?: boolean;
  onHover?: (id: string | null) => void;
}) {
  const { isCompared, toggleCompare } = useAppUi();
  const compared = isCompared(property.id);
  const location = formatPropertyLocation(property);
  const propertyHref = buildPropertyPath(property);
  const heading = property.title?.trim() ? property.title : propertyTypeLabel(property.type);
  const pricePerM2 = formatPricePerM2(property.price, property.surfaceM2);

  const mediaList = property.media ?? [];
  const hasVideo = mediaList.some((item) => item.type === MediaType.VIDEO);
  const hasTour360 = mediaList.some((item) => item.type === MediaType.TOUR_360);

  const highlights = PROPERTY_AMENITY_FIELDS.filter(({ key }) => property[key] === true)
    .slice(0, 3)
    .map(({ label }) => label);

  const photos = mediaList
    .filter((item) => item.type === MediaType.PHOTO)
    .slice()
    .sort((a, b) => {
      if (a.isCover !== b.isCover) return a.isCover ? -1 : 1;
      return a.position - b.position;
    })
    .map((item, index) => ({
      src: resolveImageUrl(item.url, 640),
      srcSet: imageSrcSet(item.url, CARD_WIDTHS),
      alt: `Foto ${index + 1} de ${heading}`,
    }));

  const images =
    photos.length > 0
      ? photos
      : property.coverPhotoUrl
        ? [
            {
              src: resolveImageUrl(property.coverPhotoUrl, 640),
              srcSet: imageSrcSet(property.coverPhotoUrl, CARD_WIDTHS),
              alt: `Foto de ${heading}`,
            },
          ]
        : [];

  return (
    <div
      className="property-card-wrapper"
      onMouseEnter={() => onHover?.(property.id)}
      onMouseLeave={() => onHover?.(null)}
    >
      <article className={`property-card${highlighted ? ' is-highlighted' : ''}`}>
        <div className="property-card-media">
          {images.length > 0 ? (
            <PhotoCarousel
              variant="card"
              images={images}
              sizes="(max-width: 700px) 100vw, 420px"
              href={propertyHref}
              intervalMs={5500}
              delayMs={400 + ((property.id.charCodeAt(0) * 17 + property.id.length * 41) % 2400)}
            />
          ) : (
            <Link href={propertyHref} className="property-card-photo-placeholder">
              Sin foto disponible
            </Link>
          )}

          <div className="property-card-overlays">
            <span className="badge badge-solid">
              {property.operationType === OperationType.RENT ? 'Alquiler' : 'Venta'} ·{' '}
              {propertyTypeLabel(property.type)}
            </span>
            {hasVideo && (
              <span className="badge badge-media">
                <IconPlay size={11} />
                Video
              </span>
            )}
            {hasTour360 && (
              <span className="badge badge-media">
                <Icon360 size={12} />
                360°
              </span>
            )}
            {commuteDurationMinutes !== undefined && (
              <span className="badge">{commuteDurationMinutes} min</span>
            )}
          </div>

          <div className="property-card-top-actions">
            <SaveToListButton propertyId={property.id} className="property-card-save" compact />
            <button
              type="button"
              className={`btn-icon-circle${compared ? ' is-active' : ''}`}
              aria-label={compared ? 'Quitar del comparador' : 'Comparar propiedad'}
              title={compared ? 'Quitar del comparador' : 'Comparar propiedad'}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                toggleCompare(property);
              }}
            >
              <IconCompare size={15} />
            </button>
          </div>
        </div>

        <div className="property-card-content">
          <Link href={propertyHref} className="property-card-body">
            <div className="property-card-price-row">
              <p className="property-card-price">
                {formatListingPrice(property.price, property.operationType)}
              </p>
              {pricePerM2 && <span className="property-card-unit">{pricePerM2}</span>}
            </div>

            <p className="property-card-title">{heading}</p>

            {location && (
              <p className="property-card-location">
                <IconPin size={14} />
                <span>{location}</span>
              </p>
            )}

            {(property.surfaceM2 ||
              property.bedrooms !== null ||
              property.bathrooms !== null ||
              property.parkingSpaces !== null) && (
              <ul className="property-card-specs">
                {property.surfaceM2 && (
                  <li>
                    <IconArea size={14} />
                    <span>{formatSurface(property.surfaceM2)}</span>
                  </li>
                )}
                {property.bedrooms !== null && (
                  <li>
                    <IconBed size={14} />
                    <span>{property.bedrooms} hab.</span>
                  </li>
                )}
                {property.bathrooms !== null && (
                  <li>
                    <IconBath size={14} />
                    <span>{property.bathrooms} baños</span>
                  </li>
                )}
                {property.parkingSpaces !== null && (
                  <li>
                    <IconCar size={14} />
                    <span>{property.parkingSpaces} estac.</span>
                  </li>
                )}
              </ul>
            )}

            {highlights.length > 0 && (
              <div className="property-card-amenity-chips">
                {highlights.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            )}
          </Link>
        </div>
      </article>
    </div>
  );
}
