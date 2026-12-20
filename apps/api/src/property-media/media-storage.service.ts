import { randomUUID } from 'node:crypto';
import { createReadStream, promises as fs } from 'node:fs';
import * as path from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DeleteObjectsCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
// eslint-disable-next-line @typescript-eslint/no-require-imports
import sharp = require('sharp');
import { IMAGE_VARIANT_WIDTHS } from './image-variants.handler';

const EXTENSION_CONTENT_TYPES: Record<string, string> = {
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

const RESIZABLE_IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable';

interface R2Config {
  bucket: string;
  publicUrl: string;
  client: S3Client;
}

/**
 * Almacenamiento de medios (fotos, videos, tours 360 y assets del broker).
 *
 * - Si estan configuradas las variables de Cloudflare R2 (`R2_ACCOUNT_ID` o
 *   `R2_ENDPOINT`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` y
 *   `R2_PUBLIC_URL`), sube los archivos directamente a R2 con egress gratuito,
 *   pre-genera variantes WebP (320/640/1080/1600) para fotos y devuelve URLs
 *   publicas absolutas (`https://.../properties/<propertyId>/<uuid>.<ext>`).
 * - Sin variables R2 (desarrollo local y tests), usa el filesystem local bajo
 *   `<MEDIA_STORAGE_PATH>/<propertyId>/<uuid>.<ext>` y devuelve rutas
 *   relativas (`/media/properties/...`).
 */
@Injectable()
export class MediaStorageService {
  private readonly logger = new Logger(MediaStorageService.name);
  private readonly storageRoot: string;
  private readonly publicUrlPrefix = '/media/properties';
  private readonly brokerPublicUrlPrefix = '/media/broker';
  private readonly r2: R2Config | null;

  constructor(private readonly configService: ConfigService) {
    const configuredPath = this.configService.get<string>(
      'MEDIA_STORAGE_PATH',
      'storage/properties',
    );
    this.storageRoot = path.isAbsolute(configuredPath)
      ? configuredPath
      : path.join(process.cwd(), configuredPath);

    this.r2 = this.initR2Config(configService);
    if (this.r2) {
      this.logger.log(
        `Almacenamiento Cloudflare R2 activo (bucket=${this.r2.bucket}, publicUrl=${this.r2.publicUrl})`,
      );
    }
  }

  private initR2Config(configService: ConfigService): R2Config | null {
    const publicUrl = (configService.get<string>('R2_PUBLIC_URL') ?? '')
      .trim()
      .replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(publicUrl)) {
      return null;
    }

    const accountId = (configService.get<string>('R2_ACCOUNT_ID') ?? '').trim();
    const explicitEndpoint = (configService.get<string>('R2_ENDPOINT') ?? '').trim();
    const endpoint =
      explicitEndpoint ||
      (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '');
    const bucket = (configService.get<string>('R2_BUCKET') ?? '').trim();
    const accessKeyId = (configService.get<string>('R2_ACCESS_KEY_ID') ?? '').trim();
    const secretAccessKey = (configService.get<string>('R2_SECRET_ACCESS_KEY') ?? '').trim();

    if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
      return null;
    }

    const client = new S3Client({
      region: 'auto',
      endpoint,
      credentials: { accessKeyId, secretAccessKey },
    });

    return { bucket, publicUrl, client };
  }

  isR2Enabled(): boolean {
    return this.r2 !== null;
  }

  getPublicUrlPrefix(): string {
    return this.publicUrlPrefix;
  }

  getStorageRoot(): string {
    return this.storageRoot;
  }

  async saveFile(
    propertyId: string,
    file: { originalname: string; buffer?: Buffer; path?: string },
  ): Promise<string> {
    const extension = path.extname(file.originalname).toLowerCase();
    const filename = `${randomUUID()}${extension}`;

    if (this.r2) {
      return this.saveFileToR2(this.r2, propertyId, filename, extension, file);
    }

    const propertyDir = path.join(this.storageRoot, propertyId);
    await fs.mkdir(propertyDir, { recursive: true });
    const filePath = path.join(propertyDir, filename);

    if (file.path) {
      // copyFile y no rename: el temporal puede estar en otro volumen.
      await fs.copyFile(file.path, filePath);
    } else {
      await fs.writeFile(filePath, file.buffer ?? Buffer.alloc(0));
    }

    return `${this.publicUrlPrefix}/${propertyId}/${filename}`;
  }

  async saveBrokerAsset(
    kind: 'logo' | 'photo',
    file: { originalname: string; buffer?: Buffer; path?: string },
  ): Promise<string> {
    const extension = path.extname(file.originalname).toLowerCase() || '.png';

    if (this.r2) {
      const filename = `${kind}-${Date.now()}${extension}`;
      const key = `broker/${filename}`;
      const body = file.buffer ?? (file.path ? await fs.readFile(file.path) : Buffer.alloc(0));
      await this.r2.client.send(
        new PutObjectCommand({
          Bucket: this.r2.bucket,
          Key: key,
          Body: body,
          ContentType: this.contentTypeFor(extension),
          CacheControl: IMMUTABLE_CACHE_CONTROL,
        }),
      );
      return `${this.r2.publicUrl}/${key}`;
    }

    const brokerDir = path.join(this.storageRoot, '..', 'broker');
    await fs.mkdir(brokerDir, { recursive: true });
    const filename = `${kind}${extension}`;
    const filePath = path.join(brokerDir, filename);

    if (file.path) {
      await fs.copyFile(file.path, filePath);
    } else {
      await fs.writeFile(filePath, file.buffer ?? Buffer.alloc(0));
    }

    return `${this.brokerPublicUrlPrefix}/${filename}`;
  }

  async deleteFile(url: string): Promise<void> {
    if (this.r2 && url.startsWith(`${this.r2.publicUrl}/`)) {
      const key = url.slice(this.r2.publicUrl.length + 1);
      await this.deleteFromR2(this.r2, key);
      return;
    }

    if (/^https?:\/\//i.test(url)) {
      return;
    }

    const filePath = this.resolveFilePath(url);
    try {
      await fs.unlink(filePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
    }
  }

  private async saveFileToR2(
    r2: R2Config,
    propertyId: string,
    filename: string,
    extension: string,
    file: { originalname: string; buffer?: Buffer; path?: string },
  ): Promise<string> {
    const key = `properties/${propertyId}/${filename}`;
    const contentType = this.contentTypeFor(extension);

    if (file.path) {
      const upload = new Upload({
        client: r2.client,
        params: {
          Bucket: r2.bucket,
          Key: key,
          Body: createReadStream(file.path),
          ContentType: contentType,
          CacheControl: IMMUTABLE_CACHE_CONTROL,
        },
      });
      await upload.done();
    } else {
      await r2.client.send(
        new PutObjectCommand({
          Bucket: r2.bucket,
          Key: key,
          Body: file.buffer ?? Buffer.alloc(0),
          ContentType: contentType,
          CacheControl: IMMUTABLE_CACHE_CONTROL,
        }),
      );
    }

    if (RESIZABLE_IMAGE_EXTENSIONS.has(extension)) {
      await this.uploadWebpVariantsToR2(r2, key, file);
    }

    return `${r2.publicUrl}/${key}`;
  }

  private async uploadWebpVariantsToR2(
    r2: R2Config,
    originalKey: string,
    file: { buffer?: Buffer; path?: string },
  ): Promise<void> {
    const source = file.buffer ?? (file.path ? await fs.readFile(file.path) : null);
    if (!source || source.length === 0) {
      return;
    }

    await Promise.all(
      IMAGE_VARIANT_WIDTHS.map(async (width) => {
        try {
          const webpBuffer = await sharp(source, { failOn: 'none' })
            .rotate()
            .resize({ width, withoutEnlargement: true })
            .webp({ quality: 72 })
            .toBuffer();

          await r2.client.send(
            new PutObjectCommand({
              Bucket: r2.bucket,
              Key: `variants/${width}/${originalKey}.webp`,
              Body: webpBuffer,
              ContentType: 'image/webp',
              CacheControl: IMMUTABLE_CACHE_CONTROL,
            }),
          );
        } catch (error) {
          this.logger.warn(
            `No se pudo generar variante WebP (${width}w) para ${originalKey}: ${
              (error as Error).message
            }`,
          );
        }
      }),
    );
  }

  private async deleteFromR2(r2: R2Config, key: string): Promise<void> {
    const keys = [key];
    const ext = path.extname(key).toLowerCase();
    if (key.startsWith('properties/') && RESIZABLE_IMAGE_EXTENSIONS.has(ext)) {
      for (const width of IMAGE_VARIANT_WIDTHS) {
        keys.push(`variants/${width}/${key}.webp`);
      }
    }

    try {
      await r2.client.send(
        new DeleteObjectsCommand({
          Bucket: r2.bucket,
          Delete: {
            Objects: keys.map((k) => ({ Key: k })),
            Quiet: true,
          },
        }),
      );
    } catch (error) {
      this.logger.warn(
        `Error al eliminar objetos en R2 (${key}): ${(error as Error).message}`,
      );
    }
  }

  private contentTypeFor(extension: string): string {
    return EXTENSION_CONTENT_TYPES[extension] ?? 'application/octet-stream';
  }

  private resolveFilePath(url: string): string {
    const relative = url.startsWith(this.publicUrlPrefix)
      ? url.slice(this.publicUrlPrefix.length)
      : url;

    return path.join(this.storageRoot, relative);
  }
}
