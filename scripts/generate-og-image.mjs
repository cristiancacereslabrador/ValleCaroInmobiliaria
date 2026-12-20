// Genera las imagenes sociales Open Graph / WhatsApp:
// 1) public/brand/og-image.jpg (1200x630 JPEG, composicion bold y centrada
//    legible tanto en tarjeta grande de PC como recortada al centro en movil).
// 2) public/brand/og-image-square.jpg (600x600 JPEG, pensada especificamente
//    para recuadros cuadrados pequenos en celular).
// Uso: node scripts/generate-og-image.mjs
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { GOLD, INK, logoSvg } from './brand-logo.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sharp = createRequire(join(root, 'apps/api/package.json'))('sharp');

const web = join(root, 'apps/web');
const heroPath = join(web, 'public/brand/hero.png');

// ---------------------------------------------------------------------------
// 1. Wide 1200x630 (center-safe: el emblema y la marca viven en el cuadro
//    central de 630x630 para que nunca se corten ni se vean diminutos).
// ---------------------------------------------------------------------------
const W = 1200;
const H = 630;
const wideOut = join(web, 'public/brand/og-image.jpg');

const wideBg = await sharp(heroPath)
  .resize(W, 900, { fit: 'cover', kernel: sharp.kernel.lanczos3 })
  .extract({ left: 0, top: 55, width: W, height: H })
  .modulate({ brightness: 1.04, saturation: 1.14 })
  .sharpen({ sigma: 0.85 })
  .toBuffer();

const wideBadge = 186;
const wideLogoPng = await sharp(Buffer.from(logoSvg({ size: 512, variant: 'any' })), {
  density: 320,
})
  .resize(wideBadge, wideBadge)
  .png()
  .toBuffer();

const wideOverlaySvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="scrim-bottom" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0D0C0A" stop-opacity="0.22"/>
      <stop offset="42%" stop-color="#0D0C0A" stop-opacity="0.34"/>
      <stop offset="72%" stop-color="#0D0C0A" stop-opacity="0.78"/>
      <stop offset="100%" stop-color="#0A0908" stop-opacity="0.93"/>
    </linearGradient>
    <radialGradient id="scrim-center" cx="50%" cy="46%" r="52%">
      <stop offset="0%" stop-color="#0D0C0A" stop-opacity="0.46"/>
      <stop offset="100%" stop-color="#0D0C0A" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gold-line" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${GOLD}" stop-opacity="0"/>
      <stop offset="50%" stop-color="#EBDCBA" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="${GOLD}" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <rect width="${W}" height="${H}" fill="url(#scrim-bottom)"/>
  <rect width="${W}" height="${H}" fill="url(#scrim-center)"/>

  <!-- Marco dorado arquitectonico -->
  <rect x="24" y="24" width="${W - 48}" height="${H - 48}" rx="14"
        fill="none" stroke="${GOLD}" stroke-opacity="0.52" stroke-width="2"/>

  <!-- Aro dorado del emblema centrado -->
  <rect x="${(W - wideBadge) / 2 - 4}" y="94" width="${wideBadge + 8}" height="${wideBadge + 8}" rx="44"
        fill="${INK}" stroke="#E5D1A6" stroke-opacity="0.9" stroke-width="3"/>

  <!-- Marca grande y super legible incluso en pantallas pequenas -->
  <text x="${W / 2}" y="388" text-anchor="middle" fill="#FCF7EE"
        font-family="Georgia, Times New Roman, serif"
        font-size="82" font-weight="700" letter-spacing="-0.6">Liseth Valladares</text>

  <rect x="${W / 2 - 190}" y="416" width="380" height="3" rx="1.5" fill="url(#gold-line)"/>

  <text x="${W / 2}" y="476" text-anchor="middle" fill="#E8D5AB"
        font-family="Segoe UI, Arial, sans-serif"
        font-size="30" font-weight="700" letter-spacing="6.5">BIENES RA&#205;CES</text>

  <text x="${W / 2}" y="534" text-anchor="middle" fill="#F3EBD8" fill-opacity="0.92"
        font-family="Segoe UI, Arial, sans-serif"
        font-size="24" font-weight="500" letter-spacing="3.5">SAN CRIST&#211;BAL &#183; T&#193;CHIRA</text>
</svg>`;

const wideInfo = await sharp(wideBg)
  .composite([
    { input: Buffer.from(wideOverlaySvg), top: 0, left: 0 },
    { input: wideLogoPng, top: 98, left: Math.round((W - wideBadge) / 2) },
  ])
  .jpeg({ quality: 84, progressive: true, mozjpeg: true })
  .toFile(wideOut);

console.log(`ok ${wideOut} (${wideInfo.width}x${wideInfo.height}, ${Math.round(wideInfo.size / 1024)} KB)`);

// ---------------------------------------------------------------------------
// 2. Square 600x600 (disenada para recuadros cuadrados pequenos en celular).
// ---------------------------------------------------------------------------
const S = 600;
const sqOut = join(web, 'public/brand/og-image-square.jpg');

const sqBg = await sharp(heroPath)
  .resize(S, S, { fit: 'cover', position: 'east', kernel: sharp.kernel.lanczos3 })
  .modulate({ brightness: 1.04, saturation: 1.14 })
  .sharpen({ sigma: 0.85 })
  .toBuffer();

const sqBadge = 216;
const sqLogoPng = await sharp(Buffer.from(logoSvg({ size: 512, variant: 'any' })), {
  density: 320,
})
  .resize(sqBadge, sqBadge)
  .png()
  .toBuffer();

const sqOverlaySvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
  <defs>
    <linearGradient id="sq-scrim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0D0C0A" stop-opacity="0.28"/>
      <stop offset="45%" stop-color="#0D0C0A" stop-opacity="0.44"/>
      <stop offset="76%" stop-color="#0D0C0A" stop-opacity="0.86"/>
      <stop offset="100%" stop-color="#0A0908" stop-opacity="0.96"/>
    </linearGradient>
    <linearGradient id="sq-gold-line" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${GOLD}" stop-opacity="0"/>
      <stop offset="50%" stop-color="#EBDCBA" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="${GOLD}" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <rect width="${S}" height="${S}" fill="url(#sq-scrim)"/>

  <!-- Marco fino dorado -->
  <rect x="18" y="18" width="${S - 36}" height="${S - 36}" rx="16"
        fill="none" stroke="${GOLD}" stroke-opacity="0.56" stroke-width="2.5"/>

  <!-- Aro dorado del emblema extra grande -->
  <rect x="${(S - sqBadge) / 2 - 4}" y="76" width="${sqBadge + 8}" height="${sqBadge + 8}" rx="50"
        fill="${INK}" stroke="#E5D1A6" stroke-opacity="0.92" stroke-width="3.5"/>

  <!-- Nombre y categoria en gran formato -->
  <text x="${S / 2}" y="398" text-anchor="middle" fill="#FCF7EE"
        font-family="Georgia, Times New Roman, serif"
        font-size="50" font-weight="700" letter-spacing="-0.4">Liseth Valladares</text>

  <rect x="${S / 2 - 140}" y="424" width="280" height="3" rx="1.5" fill="url(#sq-gold-line)"/>

  <text x="${S / 2}" y="476" text-anchor="middle" fill="#E8D5AB"
        font-family="Segoe UI, Arial, sans-serif"
        font-size="25" font-weight="700" letter-spacing="5">BIENES RA&#205;CES</text>

  <text x="${S / 2}" y="522" text-anchor="middle" fill="#F3EBD8" fill-opacity="0.90"
        font-family="Segoe UI, Arial, sans-serif"
        font-size="19" font-weight="500" letter-spacing="2.8">T&#193;CHIRA &#183; VENEZUELA</text>
</svg>`;

const sqInfo = await sharp(sqBg)
  .composite([
    { input: Buffer.from(sqOverlaySvg), top: 0, left: 0 },
    { input: sqLogoPng, top: 80, left: Math.round((S - sqBadge) / 2) },
  ])
  .jpeg({ quality: 84, progressive: true, mozjpeg: true })
  .toFile(sqOut);

console.log(`ok ${sqOut} (${sqInfo.width}x${sqInfo.height}, ${Math.round(sqInfo.size / 1024)} KB)`);
