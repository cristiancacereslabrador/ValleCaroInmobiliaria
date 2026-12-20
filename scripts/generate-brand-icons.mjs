// Genera los iconos de la marca (favicon, PWA, Apple) desde brand-logo.mjs.
// Uso: node scripts/generate-brand-icons.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { logoSvg } from './brand-logo.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// sharp vive en el workspace de la API.
const sharp = createRequire(join(root, 'apps/api/package.json'))('sharp');

const web = join(root, 'apps/web');
const outputs = [
  { file: 'public/icons/lvg-192.png', size: 192, variant: 'any' },
  { file: 'public/icons/lvg-512.png', size: 512, variant: 'any' },
  { file: 'public/icons/lvg-maskable-512.png', size: 512, variant: 'maskable' },
  { file: 'src/app/apple-icon.png', size: 180, variant: 'maskable' },
];

writeFileSync(join(web, 'src/app/icon.svg'), logoSvg({ size: 64 }));
writeFileSync(join(web, 'public/brand/logo-lvg.svg'), logoSvg({ size: 512 }));

for (const { file, size, variant } of outputs) {
  await sharp(Buffer.from(logoSvg({ size: 512, variant })), { density: 72 * (size / 512) * 4 })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(join(web, file));
  console.log('ok', file);
}

// Genera favicon.ico multi-tamano (16, 32, 48 px con frames PNG embebidos)
// para compatibilidad total con navegadores, Google Search y WhatsApp Web.
const icoSizes = [16, 32, 48];
const icoFrames = await Promise.all(
  icoSizes.map((size) =>
    sharp(Buffer.from(logoSvg({ size: 512, variant: 'any' })), { density: 288 })
      .resize(size, size)
      .png({ compressionLevel: 9 })
      .toBuffer(),
  ),
);

const header = Buffer.alloc(6 + icoFrames.length * 16);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: ICO
header.writeUInt16LE(icoFrames.length, 4);

let offset = header.length;
icoFrames.forEach((frame, index) => {
  const size = icoSizes[index];
  const entryOffset = 6 + index * 16;
  header.writeUInt8(size === 256 ? 0 : size, entryOffset);
  header.writeUInt8(size === 256 ? 0 : size, entryOffset + 1);
  header.writeUInt8(0, entryOffset + 2);
  header.writeUInt8(0, entryOffset + 3);
  header.writeUInt16LE(1, entryOffset + 4); // planes
  header.writeUInt16LE(32, entryOffset + 6); // bpp
  header.writeUInt32LE(frame.length, entryOffset + 8);
  header.writeUInt32LE(offset, entryOffset + 12);
  offset += frame.length;
});

writeFileSync(join(web, 'src/app/favicon.ico'), Buffer.concat([header, ...icoFrames]));
console.log('ok src/app/favicon.ico');
