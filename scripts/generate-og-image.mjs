// Genera la imagen social Open Graph / WhatsApp (1200x630 JPEG < 220 KB)
// combinando el fondo arquitectonico andino (public/brand/hero.png) con el
// emblema vectorial LVG de brand-logo.mjs y tipografia editorial.
// Uso: node scripts/generate-og-image.mjs
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { GOLD, INK, logoSvg } from './brand-logo.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sharp = createRequire(join(root, 'apps/api/package.json'))('sharp');

const web = join(root, 'apps/web');
const heroPath = join(web, 'public/brand/hero.png');
const outPath = join(web, 'public/brand/og-image.jpg');

const WIDTH = 1200;
const HEIGHT = 630;

// 1. Fondo arquitectonico: escala a 1200x900 y recorta desde top=55 para
// conservar completo el techo de la quinta, el cielo dorado andino y la piscina.
const background = await sharp(heroPath)
  .resize(WIDTH, 900, {
    fit: 'cover',
    kernel: sharp.kernel.lanczos3,
  })
  .extract({ left: 0, top: 55, width: WIDTH, height: HEIGHT })
  .modulate({ brightness: 1.05, saturation: 1.12 })
  .sharpen({ sigma: 0.85 })
  .toBuffer();

// 2. Emblema LVG rasterizado en alta densidad (104x104) con aro dorado fino.
const badgeSize = 104;
const logoPng = await sharp(Buffer.from(logoSvg({ size: 512, variant: 'any' })), {
  density: 288,
})
  .resize(badgeSize, badgeSize)
  .png()
  .toBuffer();

// 3. Capa editorial SVG: degradado oscuro izquierda->derecha, marco dorado y texto.
const overlaySvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <linearGradient id="scrim-h" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#0D0C0A" stop-opacity="0.94"/>
      <stop offset="44%" stop-color="#12110E" stop-opacity="0.82"/>
      <stop offset="68%" stop-color="#12110E" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#12110E" stop-opacity="0.04"/>
    </linearGradient>
    <linearGradient id="scrim-v" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0D0C0A" stop-opacity="0.18"/>
      <stop offset="70%" stop-color="#0D0C0A" stop-opacity="0.02"/>
      <stop offset="100%" stop-color="#0D0C0A" stop-opacity="0.46"/>
    </linearGradient>
    <linearGradient id="gold-rule" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#E5D1A6"/>
      <stop offset="100%" stop-color="${GOLD}" stop-opacity="0.25"/>
    </linearGradient>
  </defs>

  <!-- Scrim editorial -->
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#scrim-h)"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#scrim-v)"/>

  <!-- Marco fino arquitectonico -->
  <rect x="26" y="26" width="${WIDTH - 52}" height="${HEIGHT - 52}" rx="14"
        fill="none" stroke="${GOLD}" stroke-opacity="0.42" stroke-width="1.5"/>

  <!-- Borde dorado alrededor del emblema LVG -->
  <rect x="70" y="66" width="${badgeSize + 4}" height="${badgeSize + 4}" rx="25"
        fill="${INK}" stroke="${GOLD}" stroke-opacity="0.78" stroke-width="2"/>

  <!-- Etiqueta junto al emblema -->
  <text x="196" y="108" fill="#E5D1A6" font-family="Segoe UI, Arial, sans-serif"
        font-size="16" font-weight="600" letter-spacing="4.2">SAN CRIST&#211;BAL &#183; T&#193;CHIRA</text>
  <text x="196" y="138" fill="#F3EBD8" fill-opacity="0.90" font-family="Segoe UI, Arial, sans-serif"
        font-size="18" font-weight="400" letter-spacing="1.0">Asesor&#237;a Inmobiliaria en los Andes</text>

  <!-- Titulo principal -->
  <text x="72" y="254" fill="#F9F3E7" font-family="Georgia, Times New Roman, serif"
        font-size="62" font-weight="700" letter-spacing="-0.6">Liseth Valladares</text>
  <text x="72" y="308" fill="#E5D1A6" font-family="Georgia, Times New Roman, serif"
        font-size="36" font-style="italic" font-weight="400">Bienes Ra&#237;ces</text>

  <!-- Linea divisoria dorada -->
  <rect x="72" y="338" width="112" height="3" rx="1.5" fill="url(#gold-rule)"/>

  <!-- Descripcion clara y legible en previews pequenos -->
  <text x="72" y="392" fill="#F7EFE0" fill-opacity="0.95" font-family="Segoe UI, Arial, sans-serif"
        font-size="23" font-weight="400">Quintas, apartamentos, casas y locales</text>
  <text x="72" y="426" fill="#F7EFE0" fill-opacity="0.84" font-family="Segoe UI, Arial, sans-serif"
        font-size="21" font-weight="400">Fotos reales, datos completos y atenci&#243;n directa.</text>

  <!-- Pie con dominio y diferenciadores -->
  <rect x="72" y="492" width="328" height="48" rx="24"
        fill="#121212" fill-opacity="0.86" stroke="${GOLD}" stroke-opacity="0.76" stroke-width="1.5"/>
  <text x="236" y="523" text-anchor="middle" fill="#F9F3E7" font-family="Segoe UI, Arial, sans-serif"
        font-size="19" font-weight="600" letter-spacing="0.6">www.lisethvalladares.com</text>

  <text x="424" y="522" fill="#F3EBD8" fill-opacity="0.92" font-family="Segoe UI, Arial, sans-serif"
        font-size="15" font-weight="600" letter-spacing="1.8">VENTA &#183; ALQUILER &#183; AVAL&#218;OS</text>
</svg>`;

const info = await sharp(background)
  .composite([
    { input: Buffer.from(overlaySvg), top: 0, left: 0 },
    { input: logoPng, top: 68, left: 72 },
  ])
  .jpeg({
    quality: 84,
    progressive: true,
    mozjpeg: true,
  })
  .toFile(outPath);

console.log(`ok ${outPath} (${info.width}x${info.height}, ${Math.round(info.size / 1024)} KB)`);
