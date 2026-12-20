import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import { forwardRef, Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as QRCode from 'qrcode';
// eslint-disable-next-line @typescript-eslint/no-require-imports
import sharp = require('sharp');
import type { BrokerSettings } from '../broker-settings/entities/broker-settings.entity';
import { MediaType } from '../property-media/entities/media-type.enum';
import { MediaStorageService } from '../property-media/media-storage.service';
import { OperationType } from './entities/operation-type.enum';
import { PropertyType } from './entities/property-type.enum';
import type { PropertyWithCover } from './properties.service';

export type StoryCardFormat = 'story' | 'post';
export type StoryCardTheme = 'dark' | 'light';
export type StoryCardBadge =
  | ''
  | 'nuevo'
  | 'precio'
  | 'exclusiva'
  | 'financiamiento'
  | 'oportunidad'
  | 'vendida';

export interface StoryCardOptions {
  format?: StoryCardFormat;
  theme?: StoryCardTheme;
  mediaIds?: string[];
  badge?: StoryCardBadge;
  hidePrice?: boolean;
  cta?: string;
  includeQr?: boolean;
}

const GOLD = '#BEAF87';
const GOLD_BRIGHT = '#E6D3A7';
const GOLD_DEEP = '#8C7A52';
const CREAM = '#F7EFE0';
const INK = '#121212';

const TYPE_LABELS: Record<PropertyType, string> = {
  [PropertyType.APARTMENT]: 'Apartamento',
  [PropertyType.HOUSE]: 'Casa',
  [PropertyType.QUINTA]: 'Quinta',
  [PropertyType.TOWNHOUSE]: 'Townhouse',
  [PropertyType.PENTHOUSE]: 'Penthouse',
  [PropertyType.STUDIO]: 'Estudio',
  [PropertyType.COMMERCIAL]: 'Local comercial',
  [PropertyType.WAREHOUSE]: 'Galpón',
  [PropertyType.OFFICE]: 'Oficina',
  [PropertyType.LAND]: 'Terreno',
  [PropertyType.FARM]: 'Finca',
};

const AMENITY_HIGHLIGHTS: Array<{ key: keyof PropertyWithCover; label: string }> = [
  { key: 'hasPowerPlant', label: 'Planta eléctrica' },
  { key: 'hasCistern', label: 'Tanque de agua' },
  { key: 'hasPool', label: 'Piscina' },
  { key: 'hasSecurity', label: 'Vigilancia' },
  { key: 'isGatedCommunity', label: 'Conjunto cerrado' },
  { key: 'hasAirConditioning', label: 'A/A' },
  { key: 'hasDirectGas', label: 'Gas directo' },
  { key: 'isFurnished', label: 'Amoblado' },
  { key: 'hasGarden', label: 'Jardín' },
  { key: 'hasWaterWell', label: 'Pozo de agua' },
];

function sanitizeText(raw: string | null | undefined): string {
  if (!raw) return '';
  // Quita emojis/simbolos fuera del plano basico que librsvg en Linux dibuja como cuadros.
  return raw
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function wrapLines(text: string, maxCharsPerLine: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
      continue;
    }
    if (current) {
      lines.push(current);
      if (lines.length >= maxLines) {
        lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.,;:\s]+$/, '')}…`;
        return lines;
      }
    }
    current = word.length > maxCharsPerLine ? `${word.slice(0, maxCharsPerLine - 1)}…` : word;
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function formatPriceLabel(price: string, operationType: OperationType, hidePrice: boolean): string {
  if (hidePrice) {
    return 'Precio por WhatsApp';
  }
  const amount = Number(price);
  if (Number.isNaN(amount) || amount <= 0) {
    return 'Consultar precio';
  }
  const formatted = new Intl.NumberFormat('es-VE', {
    maximumFractionDigits: 0,
  }).format(amount);
  return operationType === OperationType.RENT ? `USD ${formatted} / mes` : `USD ${formatted}`;
}

function formatLocation(property: PropertyWithCover): string {
  const parts = [
    sanitizeText(property.urbanization || property.parish),
    sanitizeText(property.municipality || property.city),
    sanitizeText(property.state),
  ].filter(Boolean);
  const unique = [...new Set(parts)];
  return unique.length > 0 ? unique.join(' · ') : 'San Cristóbal · Táchira';
}

function resolveBadgeText(
  badge: StoryCardBadge,
  operationType: OperationType,
): { label: string; accent: 'gold' | 'urgent' | 'sold' } {
  switch (badge) {
    case 'nuevo':
      return { label: 'NUEVO INGRESO', accent: 'gold' };
    case 'precio':
      return { label: 'BAJÓ DE PRECIO', accent: 'urgent' };
    case 'exclusiva':
      return { label: 'EXCLUSIVA', accent: 'gold' };
    case 'financiamiento':
      return { label: 'FINANCIAMIENTO', accent: 'gold' };
    case 'oportunidad':
      return { label: 'OPORTUNIDAD', accent: 'urgent' };
    case 'vendida':
      return {
        label: operationType === OperationType.RENT ? 'ALQUILADA' : 'VENDIDA',
        accent: 'sold',
      };
    default:
      return {
        label: operationType === OperationType.RENT ? 'EN ALQUILER' : 'EN VENTA',
        accent: 'gold',
      };
  }
}

function resolveBrandLine(settings: BrokerSettings | null): { brand: string; phone: string } {
  const rawName = sanitizeText(settings?.advisorName);
  let brand = 'Liseth Valladares · Bienes Raíces';
  if (rawName) {
    const parts = rawName.split(/\s+/);
    const short = parts.length >= 3 ? `${parts[0]} ${parts[2]}` : parts.slice(0, 2).join(' ');
    brand = `${short} · Bienes Raíces`;
  } else if (
    settings?.businessName?.trim() &&
    !/^portal de captaciones$/i.test(settings.businessName.trim())
  ) {
    brand = sanitizeText(settings.businessName);
  }

  const phone =
    sanitizeText(settings?.phone) ||
    (settings?.whatsapp?.trim() ? `+${settings.whatsapp.replace(/\D/g, '')}` : '');

  return { brand, phone };
}

function buildShortPropertyUrl(property: PropertyWithCover, webBaseUrl: string): string {
  const origin = webBaseUrl.replace(/\/+$/, '') || 'https://www.lisethvalladares.com';
  const shortId = property.id.replace(/[^0-9a-f]/gi, '').slice(0, 8).toLowerCase();
  return shortId.length === 8 ? `${origin}/p/${shortId}` : `${origin}/properties/${property.id}`;
}

function formatShortDisplayUrl(property: PropertyWithCover, webBaseUrl: string): string {
  return buildShortPropertyUrl(property, webBaseUrl).replace(/^https?:\/\/(?:www\.)?/i, '');
}

function lvgEmblemSvg(size: number): string {
  const art =
    `<clipPath id="lvg-sky"><path d="M-80 -80 H600 V222 L438 124 L262 20 L86 124 L-80 222 Z"/></clipPath>` +
    `<g clip-path="url(#lvg-sky)"><path d="M-60 170 L40 70 L110 120 L170 30 L240 90 M290 80 L350 30 L392 60 L440 4 L560 120" fill="none" stroke="${GOLD}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></g>` +
    `<path d="M60 132 L262 14 L464 132" fill="none" stroke="${INK}" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M60 132 L262 14 L464 132" fill="none" stroke="#F3EBD8" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M245 58 H279 V90 H245 Z M262 58 V90 M245 74 H279" fill="none" stroke="#F3EBD8" stroke-width="7"/>` +
    `<path d="M164 344 H100 V168" fill="none" stroke="#F3EBD8" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M186 168 L230 344 L274 168" fill="none" stroke="#F3EBD8" stroke-width="34" stroke-linecap="round" stroke-linejoin="round" stroke-miterlimit="1"/>` +
    `<path d="M424 168 H332 V344 H424 V262 H382" fill="none" stroke="#F3EBD8" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
    <defs><clipPath id="lvg-tile"><rect width="512" height="512" rx="116"/></clipPath></defs>
    <g clip-path="url(#lvg-tile)">
      <rect width="512" height="512" fill="${INK}"/>
      <g transform="translate(256 262) scale(0.8) translate(-262 -186)">${art}</g>
    </g>
    <rect x="6" y="6" width="500" height="500" rx="112" fill="none" stroke="${GOLD_BRIGHT}" stroke-opacity="0.85" stroke-width="12"/>
  </svg>`;
}

interface CollageTile {
  left: number;
  top: number;
  width: number;
  height: number;
}

function computeCollageLayout(count: number, width: number, photoHeight: number): CollageTile[] {
  const gap = 10;
  if (count <= 1) {
    return [{ left: 0, top: 0, width, height: photoHeight }];
  }
  if (count === 2) {
    const topH = Math.round(photoHeight * 0.58);
    const botH = photoHeight - topH - gap;
    return [
      { left: 0, top: 0, width, height: topH },
      { left: 0, top: topH + gap, width, height: botH },
    ];
  }
  if (count === 3) {
    const topH = Math.round(photoHeight * 0.62);
    const botH = photoHeight - topH - gap;
    const halfW = Math.floor((width - gap) / 2);
    return [
      { left: 0, top: 0, width, height: topH },
      { left: 0, top: topH + gap, width: halfW, height: botH },
      { left: halfW + gap, top: topH + gap, width: width - halfW - gap, height: botH },
    ];
  }
  // Regla de oro inmobiliaria (4 fotos): 1 dominante grande arriba + 3 mini-fotos debajo.
  const topH = Math.round(photoHeight * 0.65);
  const botH = photoHeight - topH - gap;
  const colW = Math.floor((width - gap * 2) / 3);
  return [
    { left: 0, top: 0, width, height: topH },
    { left: 0, top: topH + gap, width: colW, height: botH },
    { left: colW + gap, top: topH + gap, width: colW, height: botH },
    { left: (colW + gap) * 2, top: topH + gap, width: width - (colW + gap) * 2, height: botH },
  ];
}

@Injectable()
export class StoryCardService {
  private readonly logger = new Logger(StoryCardService.name);

  constructor(
    @Optional()
    @Inject(forwardRef(() => MediaStorageService))
    private readonly mediaStorage?: MediaStorageService,
    @Optional()
    private readonly configService?: ConfigService,
  ) {}

  async generate(
    property: PropertyWithCover,
    settings: BrokerSettings | null,
    options: StoryCardOptions = {},
  ): Promise<{ buffer: Buffer; filename: string }> {
    const format: StoryCardFormat = options.format === 'post' ? 'post' : 'story';
    const theme: StoryCardTheme = options.theme === 'light' ? 'light' : 'dark';
    const badge: StoryCardBadge = options.badge ?? '';
    const hidePrice = Boolean(options.hidePrice);
    const includeQr = Boolean(options.includeQr);
    const isStory = format === 'story';
    const isLight = theme === 'light';

    const width = 1080;
    const height = isStory ? 1920 : 1350;
    const photoHeight = isStory ? 1090 : 710;

    // Resolver URLs seleccionadas (1 a 4 fotos).
    const selectedUrls = this.resolvePhotoUrls(property, options.mediaIds);
    const loadedBuffers = (
      await Promise.all(selectedUrls.map((url) => this.loadPhoto(url)))
    ).filter((buf): buf is Buffer => buf !== null);

    const tileCount = Math.min(4, loadedBuffers.length);
    const isCollage = tileCount >= 2;
    const layout = computeCollageLayout(Math.max(1, tileCount), width, photoHeight);

    const composites: sharp.OverlayOptions[] = [];

    if (tileCount > 0) {
      for (let i = 0; i < tileCount; i += 1) {
        const tile = layout[i];
        const resized = await sharp(loadedBuffers[i], { failOn: 'none' })
          .rotate()
          .resize(tile.width, tile.height, { fit: 'cover', position: 'attention' })
          .modulate({ brightness: 1.03, saturation: 1.08 })
          .sharpen({ sigma: 0.7 })
          .toBuffer();
        composites.push({ input: resized, top: tile.top, left: tile.left });
      }
    }

    const emblemSize = isStory ? 120 : 100;
    const emblemPng = await sharp(Buffer.from(lvgEmblemSvg(512)), { density: 288 })
      .resize(emblemSize, emblemSize)
      .png()
      .toBuffer();

    const configuredSite = this.configService?.get<string>('WEB_BASE_URL') || '';
    const siteUrl = /^https?:\/\/(?!localhost|127\.0\.0\.1)/i.test(configuredSite)
      ? configuredSite
      : 'https://www.lisethvalladares.com';
    const shortUrl = buildShortPropertyUrl(property, siteUrl);
    const footerUrl = formatShortDisplayUrl(property, siteUrl);

    const overlaySvg = this.buildOverlaySvg({
      property,
      settings,
      width,
      height,
      photoHeight,
      isStory,
      isLight,
      isCollage,
      badge,
      hidePrice,
      customCta: options.cta,
      includeQr,
      footerUrl,
    });
    composites.push({ input: Buffer.from(overlaySvg), top: 0, left: 0 });
    composites.push({
      input: emblemPng,
      top: isStory ? 64 : 46,
      left: width - emblemSize - (isStory ? 64 : 50),
    });

    if (includeQr) {
      const qrSize = isStory ? 156 : 132;
      const qrSvg = await QRCode.toString(shortUrl, {
        type: 'svg',
        margin: 1,
        width: qrSize,
        color: { dark: '#121212', light: '#FFFFFF' },
      });
      const qrPng = await sharp(Buffer.from(qrSvg)).resize(qrSize, qrSize).png().toBuffer();
      const padX = isStory ? 72 : 60;
      const qrCardW = qrSize + 24;
      const qrTop = photoHeight + (isStory ? 44 : 28);
      const qrLeft = width - padX - qrCardW + 12;
      composites.push({ input: qrPng, top: qrTop + 12, left: qrLeft });
    }

    const bgRgb = isLight
      ? { r: 245, g: 241, b: 232, alpha: 1 }
      : { r: 16, g: 15, b: 13, alpha: 1 };

    const buffer = await sharp({
      create: { width, height, channels: 4, background: bgRgb },
    })
      .composite(composites)
      .jpeg({ quality: 92, progressive: true, mozjpeg: true, chromaSubsampling: '4:4:4' })
      .toBuffer();

    const slugBase = slugify(sanitizeText(property.title || TYPE_LABELS[property.type] || 'propiedad')).slice(
      0,
      36,
    );
    const prefix = isCollage ? (isStory ? 'collage-estado' : 'collage-post') : isStory ? 'estado' : 'post';

    return {
      buffer,
      filename: `${prefix}-${slugBase || property.id.slice(0, 8)}.jpg`,
    };
  }

  private resolvePhotoUrls(property: PropertyWithCover, mediaIds?: string[]): string[] {
    const photos = (property.media ?? [])
      .filter((item) => item.type === MediaType.PHOTO)
      .sort((a, b) => (a.isCover === b.isCover ? a.position - b.position : a.isCover ? -1 : 1));

    if (mediaIds && mediaIds.length > 0) {
      const byId = new Map(photos.map((item) => [item.id, item.url]));
      const chosen = mediaIds
        .map((id) => byId.get(id.trim()))
        .filter((url): url is string => Boolean(url))
        .slice(0, 4);
      if (chosen.length > 0) {
        return chosen;
      }
    }

    if (property.coverPhotoUrl?.trim()) {
      return [property.coverPhotoUrl.trim()];
    }
    if (photos.length > 0) {
      return [photos[0].url];
    }
    return [];
  }

  private buildOverlaySvg(params: {
    property: PropertyWithCover;
    settings: BrokerSettings | null;
    width: number;
    height: number;
    photoHeight: number;
    isStory: boolean;
    isLight: boolean;
    isCollage: boolean;
    badge: StoryCardBadge;
    hidePrice: boolean;
    customCta?: string;
    includeQr: boolean;
    footerUrl: string;
  }): string {
    const {
      property,
      settings,
      width,
      height,
      photoHeight,
      isStory,
      isLight,
      isCollage,
      badge,
      hidePrice,
      customCta,
      includeQr,
      footerUrl,
    } = params;

    const panelBg = isLight ? '#F5F1E8' : '#100F0D';
    const textPrimary = isLight ? '#141311' : CREAM;
    const textMuted = isLight ? '#4A463E' : '#E6DFD2';
    const priceColor = isLight ? '#7A6539' : GOLD_BRIGHT;
    const cardFill = isLight ? '#FFFFFF' : '#1B1916';
    const cardBorder = isLight ? '#D4C7A9' : GOLD;
    const statLabelColor = isLight ? '#746649' : GOLD_BRIGHT;
    const frameOpacity = isLight ? '0.55' : '0.42';

    const badgeMeta = resolveBadgeText(badge, property.operationType);
    const typeLabel = (TYPE_LABELS[property.type] ?? property.type).toUpperCase();
    const priceLabel = formatPriceLabel(property.price, property.operationType, hidePrice);
    const titleRaw =
      sanitizeText(property.title) ||
      `${TYPE_LABELS[property.type]} en ${
        property.operationType === OperationType.RENT ? 'alquiler' : 'venta'
      }`;
    const maxTitleChars = includeQr ? (isStory ? 24 : 27) : isStory ? 28 : 32;
    const titleLines = wrapLines(titleRaw, maxTitleChars, 2);
    const location = formatLocation(property);
    const { brand, phone } = resolveBrandLine(settings);

    const specs: Array<{ value: string; label: string }> = [];
    if (property.surfaceM2 && Number(property.surfaceM2) > 0) {
      specs.push({
        value: `${Math.round(Number(property.surfaceM2))} m²`,
        label: 'Construcción',
      });
    } else if (property.landSurfaceM2 && Number(property.landSurfaceM2) > 0) {
      specs.push({
        value: `${Math.round(Number(property.landSurfaceM2))} m²`,
        label: 'Terreno',
      });
    }
    if (property.bedrooms !== null && property.bedrooms > 0) {
      specs.push({
        value: String(property.bedrooms),
        label: property.bedrooms === 1 ? 'Habitación' : 'Habitaciones',
      });
    }
    if (property.bathrooms !== null && property.bathrooms > 0) {
      specs.push({
        value: String(property.bathrooms),
        label: property.bathrooms === 1 ? 'Baño' : 'Baños',
      });
    }
    if (property.parkingSpaces !== null && property.parkingSpaces > 0) {
      specs.push({
        value: String(property.parkingSpaces),
        label: property.parkingSpaces === 1 ? 'Puesto' : 'Puestos',
      });
    }
    const visibleSpecs = specs.slice(0, 4);

    const amenities = AMENITY_HIGHLIGHTS.filter(({ key }) => property[key] === true)
      .slice(0, 3)
      .map(({ label }) => label);

    const padX = isStory ? 72 : 60;
    const badgeTop = isStory ? 72 : 52;
    const badgeW = Math.min(360, Math.max(216, badgeMeta.label.length * 18 + 64));
    const typeBadgeW = Math.min(300, Math.max(150, typeLabel.length * 16 + 52));

    const badgeFill =
      badgeMeta.accent === 'urgent'
        ? '#B8332A'
        : badgeMeta.accent === 'sold'
          ? '#1F6F5C'
          : 'url(#gold-pill)';
    const badgeTextColor = badgeMeta.accent === 'gold' ? INK : '#FFFFFF';

    const contentTop = photoHeight + (isStory ? 46 : 32);
    const priceFontSize = hidePrice ? (isStory ? 54 : 46) : isStory ? 80 : 66;
    const priceY = contentTop + (isStory ? 62 : 48);
    const titleStartY = priceY + (isStory ? 78 : 62);
    const titleLineHeight = isStory ? 58 : 48;
    const locationY = titleStartY + titleLines.length * titleLineHeight + (isStory ? 22 : 16);
    const specsY = locationY + (isStory ? 54 : 36);
    const specBoxH = isStory ? 124 : 100;
    const amenitiesY = specsY + (visibleSpecs.length > 0 ? specBoxH + (isStory ? 44 : 34) : 26);
    const ctaY = height - (isStory ? 236 : 178);
    const footerBrandY = height - (isStory ? 100 : 66);
    const footerUrlY = height - (isStory ? 56 : 34);

    const gap = 18;
    const innerWidth = width - padX * 2;
    const specCount = visibleSpecs.length;
    const specBoxW = specCount > 0 ? Math.floor((innerWidth - gap * (specCount - 1)) / specCount) : 0;

    const specsSvg = visibleSpecs
      .map((item, idx) => {
        const x = padX + idx * (specBoxW + gap);
        const cx = x + specBoxW / 2;
        return `
          <rect x="${x}" y="${specsY}" width="${specBoxW}" height="${specBoxH}" rx="18"
                fill="${cardFill}" stroke="${cardBorder}" stroke-opacity="0.6" stroke-width="2"/>
          <text x="${cx}" y="${specsY + (isStory ? 58 : 46)}" text-anchor="middle" fill="${textPrimary}"
                font-family="Georgia, Liberation Serif, DejaVu Serif, Times New Roman, serif"
                font-size="${isStory ? 42 : 34}" font-weight="700">${escapeXml(item.value)}</text>
          <text x="${cx}" y="${specsY + (isStory ? 98 : 80)}" text-anchor="middle" fill="${statLabelColor}"
                font-family="DejaVu Sans, Liberation Sans, Segoe UI, Arial, sans-serif"
                font-size="${isStory ? 21 : 18}" font-weight="500">${escapeXml(item.label)}</text>
        `;
      })
      .join('');

    const titleSvg = titleLines
      .map(
        (line, idx) => `
          <text x="${padX}" y="${titleStartY + idx * titleLineHeight}" fill="${textPrimary}"
                font-family="Georgia, Liberation Serif, DejaVu Serif, Times New Roman, serif"
                font-size="${isStory ? 48 : 40}" font-weight="700">${escapeXml(line)}</text>
        `,
      )
      .join('');

    const amenitiesSvg =
      amenities.length > 0
        ? `<text x="${padX}" y="${amenitiesY}" fill="${statLabelColor}" fill-opacity="0.94"
                font-family="DejaVu Sans, Liberation Sans, Segoe UI, Arial, sans-serif"
                font-size="${isStory ? 25 : 21}" font-weight="600" letter-spacing="0.8">${escapeXml(
                  amenities.join('   ·   '),
                )}</text>`
        : '';

    const qrSize = isStory ? 156 : 132;
    const qrCardW = qrSize + 24;
    const qrCardH = qrSize + 52;
    const qrCardX = width - padX - qrCardW;
    const qrCardY = photoHeight + (isStory ? 44 : 28);
    const qrFrameSvg = includeQr
      ? `
        <rect x="${qrCardX}" y="${qrCardY}" width="${qrCardW}" height="${qrCardH}" rx="18"
              fill="#FFFFFF" stroke="${GOLD}" stroke-opacity="0.85" stroke-width="2.5"/>
        <text x="${qrCardX + qrCardW / 2}" y="${qrCardY + qrCardH - 14}" text-anchor="middle" fill="${INK}"
              font-family="DejaVu Sans, Liberation Sans, Segoe UI, Arial, sans-serif"
              font-size="16" font-weight="700" letter-spacing="0.8">VER FICHA</text>
      `
      : '';

    const cleanCustomCta = sanitizeText(customCta).slice(0, 46);
    const ctaText =
      cleanCustomCta || (phone ? `WhatsApp · ${phone}` : 'Escríbenos por WhatsApp');
    const ctaFill = isLight ? INK : 'url(#gold-pill)';
    const ctaTextColor = isLight ? CREAM : INK;

    const seamSvg = isCollage
      ? `<rect x="0" y="${photoHeight - 3}" width="${width}" height="4" fill="${GOLD}" fill-opacity="0.72"/>`
      : `<rect x="0" y="${photoHeight - 250}" width="${width}" height="254" fill="url(#photo-seam)"/>`;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs>
        <linearGradient id="top-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0C0B09" stop-opacity="0.62"/>
          <stop offset="28%" stop-color="#0C0B09" stop-opacity="0.06"/>
          <stop offset="100%" stop-color="#0C0B09" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="photo-seam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${panelBg}" stop-opacity="0"/>
          <stop offset="56%" stop-color="${panelBg}" stop-opacity="0.48"/>
          <stop offset="100%" stop-color="${panelBg}" stop-opacity="1"/>
        </linearGradient>
        <linearGradient id="gold-pill" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#DFC99B"/>
          <stop offset="100%" stop-color="${GOLD}"/>
        </linearGradient>
      </defs>

      <!-- Degradado superior para contraste de badges y logo -->
      <rect x="0" y="0" width="${width}" height="260" fill="url(#top-fade)"/>

      <!-- Transicion entre fotos y panel -->
      ${seamSvg}

      <!-- Panel inferior -->
      <rect x="0" y="${photoHeight}" width="${width}" height="${height - photoHeight}" fill="${panelBg}"/>

      <!-- Marco dorado fino -->
      <rect x="30" y="30" width="${width - 60}" height="${height - 60}" rx="28"
            fill="none" stroke="${GOLD}" stroke-opacity="${frameOpacity}" stroke-width="2"/>

      <!-- Badges superiores izquierdos -->
      <rect x="${padX}" y="${badgeTop}" width="${badgeW}" height="62" rx="31" fill="${badgeFill}"/>
      <text x="${padX + badgeW / 2}" y="${badgeTop + 40}" text-anchor="middle" fill="${badgeTextColor}"
            font-family="DejaVu Sans, Liberation Sans, Segoe UI, Arial, sans-serif"
            font-size="24" font-weight="700" letter-spacing="2.4">${escapeXml(badgeMeta.label)}</text>

      <rect x="${padX + badgeW + 14}" y="${badgeTop}" width="${typeBadgeW}" height="62" rx="31"
            fill="#121212" fill-opacity="0.82" stroke="${GOLD_BRIGHT}" stroke-opacity="0.72" stroke-width="2"/>
      <text x="${padX + badgeW + 14 + typeBadgeW / 2}" y="${badgeTop + 40}" text-anchor="middle" fill="${CREAM}"
            font-family="DejaVu Sans, Liberation Sans, Segoe UI, Arial, sans-serif"
            font-size="21" font-weight="600" letter-spacing="1.8">${escapeXml(typeLabel)}</text>

      <!-- Precio protagonista -->
      <text x="${padX}" y="${priceY}" fill="${priceColor}"
            font-family="Georgia, Liberation Serif, DejaVu Serif, Times New Roman, serif"
            font-size="${priceFontSize}" font-weight="700" letter-spacing="-0.8">${escapeXml(priceLabel)}</text>

      <!-- Titulo del inmueble -->
      ${titleSvg}

      <!-- Ubicacion con icono de pin -->
      <g transform="translate(${padX}, ${locationY - 24})">
        <path d="M12 2C7.6 2 4 5.6 4 10c0 5.7 8 13 8 13s8-7.3 8-13c0-4.4-3.6-8-8-8zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6z"
              fill="${isLight ? GOLD_DEEP : GOLD}"/>
      </g>
      <text x="${padX + 36}" y="${locationY}" fill="${textMuted}" fill-opacity="0.94"
            font-family="DejaVu Sans, Liberation Sans, Segoe UI, Arial, sans-serif"
            font-size="${isStory ? 27 : 23}" font-weight="500">${escapeXml(
              includeQr && location.length > 46 ? `${location.slice(0, 45)}…` : location,
            )}</text>

      <!-- Tarjeta QR opcional -->
      ${qrFrameSvg}

      <!-- Tarjetas de especificaciones -->
      ${specsSvg}

      <!-- Comodidades destacadas -->
      ${amenitiesSvg}

      <!-- Boton CTA WhatsApp -->
      <rect x="${padX}" y="${ctaY}" width="${innerWidth}" height="${isStory ? 90 : 74}" rx="${isStory ? 45 : 37}"
            fill="${ctaFill}"/>
      <text x="${width / 2}" y="${ctaY + (isStory ? 56 : 47)}" text-anchor="middle" fill="${ctaTextColor}"
            font-family="DejaVu Sans, Liberation Sans, Segoe UI, Arial, sans-serif"
            font-size="${isStory ? 31 : 26}" font-weight="700" letter-spacing="0.6">${escapeXml(ctaText)}</text>

      <!-- Firma de marca -->
      <text x="${width / 2}" y="${footerBrandY}" text-anchor="middle" fill="${textPrimary}"
            font-family="DejaVu Sans, Liberation Sans, Segoe UI, Arial, sans-serif"
            font-size="${isStory ? 24 : 21}" font-weight="700" letter-spacing="3.4">${escapeXml(brand.toUpperCase())}</text>
      <text x="${width / 2}" y="${footerUrlY}" text-anchor="middle" fill="${isLight ? GOLD_DEEP : GOLD}"
            font-family="DejaVu Sans, Liberation Sans, Segoe UI, Arial, sans-serif"
            font-size="${isStory ? 23 : 20}" font-weight="500" letter-spacing="1.2">${escapeXml(footerUrl)}</text>
    </svg>`;
  }

  private async loadPhoto(url: string | null): Promise<Buffer | null> {
    if (!url?.trim()) return null;
    const trimmed = url.trim();

    if (/^https?:\/\//i.test(trimmed)) {
      try {
        const res = await fetch(trimmed, { signal: AbortSignal.timeout(8000) });
        if (!res.ok) return null;
        return Buffer.from(await res.arrayBuffer());
      } catch (err) {
        this.logger.warn(`No se pudo descargar foto remota para story card: ${(err as Error).message}`);
        return null;
      }
    }

    if (this.mediaStorage) {
      try {
        const prefix = this.mediaStorage.getPublicUrlPrefix();
        const relative = trimmed.startsWith(prefix) ? trimmed.slice(prefix.length) : trimmed;
        const safePath = path.join(this.mediaStorage.getStorageRoot(), relative);
        return await fs.readFile(safePath);
      } catch {
        return null;
      }
    }

    return null;
  }
}
