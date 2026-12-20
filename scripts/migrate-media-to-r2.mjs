#!/usr/bin/env node
/**
 * Migra los archivos existentes en storage local (`/app/apps/api/storage`)
 * hacia Cloudflare R2 y actualiza las URLs relativas (`/media/...`) en MariaDB
 * (`property_media.url`, `broker_settings.logoUrl`, `broker_settings.photoUrl`).
 *
 * - Configura CORS GET/HEAD en el bucket R2 (necesario para visor 360° WebGL).
 * - Sube todas las fotos, videos y assets del broker (`properties/` y `broker/`).
 * - Genera y sube las variantes WebP (`320`, `640`, `1080`, `1600`) para cada
 *   foto bajo `variants/<w>/properties/<propertyId>/<filename>.webp`.
 * - Idempotente: si un objeto ya existe en R2 (HeadObject OK) lo omite.
 *
 * Uso dentro del contenedor `api`:
 *   NODE_PATH=/app/node_modules node /tmp/migrate-media-to-r2.mjs
 */
import { createReadStream, promises as fs } from 'node:fs';
import * as path from 'node:path';
import {
  HeadObjectCommand,
  PutBucketCorsCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import mysql from 'mysql2/promise';
import sharp from 'sharp';

const IMAGE_WIDTHS = [320, 640, 1080, 1600];
const RESIZABLE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const IMMUTABLE_CC = 'public, max-age=31536000, immutable';
const CONTENT_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.m4v': 'video/x-m4v',
};

const accountId = (process.env.R2_ACCOUNT_ID || '').trim();
const endpoint =
  (process.env.R2_ENDPOINT || '').trim() ||
  (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '');
const bucket = (process.env.R2_BUCKET || '').trim();
const accessKeyId = (process.env.R2_ACCESS_KEY_ID || '').trim();
const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || '').trim();
const publicUrl = (process.env.R2_PUBLIC_URL || '').trim().replace(/\/+$/, '');

if (!endpoint || !bucket || !accessKeyId || !secretAccessKey || !publicUrl) {
  console.error('Faltan variables R2_* en el entorno.');
  process.exit(1);
}

const s3 = new S3Client({
  region: 'auto',
  endpoint,
  credentials: { accessKeyId, secretAccessKey },
});

const storageBase = path.resolve(process.cwd(), 'storage');

async function existsInR2(key) {
  try {
    await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return true;
  } catch {
    return false;
  }
}

async function uploadFile(localPath, key) {
  if (await existsInR2(key)) {
    return 'skipped';
  }
  const ext = path.extname(localPath).toLowerCase();
  const contentType = CONTENT_TYPES[ext] || 'application/octet-stream';
  const stat = await fs.stat(localPath);

  if (stat.size > 5 * 1024 * 1024) {
    const upload = new Upload({
      client: s3,
      params: {
        Bucket: bucket,
        Key: key,
        Body: createReadStream(localPath),
        ContentType: contentType,
        CacheControl: IMMUTABLE_CC,
      },
    });
    await upload.done();
  } else {
    const body = await fs.readFile(localPath);
    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        CacheControl: IMMUTABLE_CC,
      }),
    );
  }
  return 'uploaded';
}

async function ensureAndUploadVariant(sourcePath, originalKey, width) {
  const variantKey = `variants/${width}/${originalKey}.webp`;
  if (await existsInR2(variantKey)) {
    return 'skipped';
  }

  // Reutiliza variante ya generada en disco si existe
  const localVariant = path.join(
    storageBase,
    'variants',
    String(width),
    originalKey.replace(/^properties\//, '') + '.webp',
  );
  let webpBuffer;
  try {
    webpBuffer = await fs.readFile(localVariant);
  } catch {
    webpBuffer = await sharp(sourcePath, { failOn: 'none' })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 72 })
      .toBuffer();
  }

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: variantKey,
      Body: webpBuffer,
      ContentType: 'image/webp',
      CacheControl: IMMUTABLE_CC,
    }),
  );
  return 'uploaded';
}

async function walk(dir) {
  const results = [];
  let entries = [];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await walk(full)));
    } else if (entry.isFile() && entry.name !== '.gitkeep') {
      results.push(full);
    }
  }
  return results;
}

async function main() {
  console.log(`=== Configurando CORS en bucket R2 (${bucket}) ===`);
  try {
    await s3.send(
      new PutBucketCorsCommand({
        Bucket: bucket,
        CORSConfiguration: {
          CORSRules: [
            {
              AllowedOrigins: ['*'],
              AllowedMethods: ['GET', 'HEAD'],
              AllowedHeaders: ['*'],
              ExposeHeaders: ['ETag', 'Content-Length', 'Content-Range'],
              MaxAgeSeconds: 86400,
            },
          ],
        },
      }),
    );
    console.log('CORS configurado OK.');
  } catch (err) {
    console.warn(`Aviso CORS (puedes configurarlo manual si hace falta): ${err.message}`);
  }

  let uploaded = 0;
  let skipped = 0;
  let variantsUploaded = 0;
  let variantsSkipped = 0;

  // 1. Subir properties/* + generar/subir 4 variantes WebP
  const propFiles = await walk(path.join(storageBase, 'properties'));
  console.log(`=== Migrando ${propFiles.length} archivos de properties/ ===`);
  for (const file of propFiles) {
    const rel = path.relative(storageBase, file).replace(/\\/g, '/');
    const st = await uploadFile(file, rel);
    if (st === 'uploaded') uploaded++;
    else skipped++;

    const ext = path.extname(file).toLowerCase();
    if (RESIZABLE_EXTS.has(ext)) {
      for (const w of IMAGE_WIDTHS) {
        try {
          const vst = await ensureAndUploadVariant(file, rel, w);
          if (vst === 'uploaded') variantsUploaded++;
          else variantsSkipped++;
        } catch (err) {
          console.warn(`Error variante ${w}w para ${rel}: ${err.message}`);
        }
      }
    }
  }

  // 2. Subir broker/* (logo y foto del asesor)
  const brokerFiles = await walk(path.join(storageBase, 'broker'));
  console.log(`=== Migrando ${brokerFiles.length} archivos de broker/ ===`);
  for (const file of brokerFiles) {
    const rel = path.relative(storageBase, file).replace(/\\/g, '/');
    const st = await uploadFile(file, rel);
    if (st === 'uploaded') uploaded++;
    else skipped++;
  }

  console.log(
    `Subida R2 completa: originales=${uploaded} (omitidos=${skipped}), variantes=${variantsUploaded} (omitidas=${variantsSkipped})`,
  );

  // 3. Actualizar URLs relativas `/media/...` -> `${publicUrl}/...` en MariaDB
  console.log('=== Actualizando URLs en MariaDB ===');
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'mariadb',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USERNAME || 'real_estate',
    password: process.env.DB_PASSWORD || 'real_estate',
    database: process.env.DB_DATABASE || 'real_estate',
  });

  try {
    const [mediaRes] = await conn.execute(
      `UPDATE property_media
       SET url = CONCAT(?, SUBSTRING(url, 7))
       WHERE url LIKE '/media/%'`,
      [publicUrl],
    );
    const [logoRes] = await conn.execute(
      `UPDATE broker_settings
       SET logo_url = CONCAT(?, SUBSTRING(logo_url, 7))
       WHERE logo_url LIKE '/media/%'`,
      [publicUrl],
    );
    const [photoRes] = await conn.execute(
      `UPDATE broker_settings
       SET photo_url = CONCAT(?, SUBSTRING(photo_url, 7))
       WHERE photo_url LIKE '/media/%'`,
      [publicUrl],
    );

    console.log(
      `BD actualizada: property_media=${mediaRes.affectedRows}, broker_logo=${logoRes.affectedRows}, broker_photo=${photoRes.affectedRows}`,
    );

    const [sample] = await conn.execute(
      'SELECT url FROM property_media LIMIT 3',
    );
    console.log('Muestra property_media.url:', sample);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
