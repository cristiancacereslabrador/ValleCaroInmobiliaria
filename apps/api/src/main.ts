import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import * as cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { createImageVariantsHandler } from './property-media/image-variants.handler';
import { MediaStorageService } from './property-media/media-storage.service';

function isLocalDevOrigin(origin: string): boolean {
  if (process.env.NODE_ENV === 'production') {
    return false;
  }
  try {
    const url = new URL(origin);
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      (url.hostname === 'localhost' ||
        url.hostname === '127.0.0.1' ||
        url.hostname.endsWith('.trycloudflare.com'))
    );
  } catch {
    return false;
  }
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.disable('x-powered-by');
  expressApp.set('trust proxy', ['loopback', 'linklocal', 'uniquelocal']);
  app.use((_req: unknown, res: { setHeader: (k: string, v: string) => void }, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.setGlobalPrefix('api/v1');
  app.use(cookieParser());
  app.use(
    '/media/w',
    createImageVariantsHandler(app.get(MediaStorageService).getStorageRoot()),
  );

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const origins = (process.env.CORS_ORIGINS ?? process.env.WEB_BASE_URL ?? 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: (requestOrigin, callback) => {
      if (!requestOrigin || origins.includes(requestOrigin) || isLocalDevOrigin(requestOrigin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Not allowed by CORS: ${requestOrigin}`));
    },
    credentials: true,
  });

  await app.listen(process.env.PORT ?? 3001);
  const httpServer = app.getHttpServer();
  httpServer.setTimeout(30 * 60 * 1000);
  httpServer.headersTimeout = 31 * 60 * 1000;
  httpServer.requestTimeout = 30 * 60 * 1000;
}
bootstrap();
