import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

export interface RateLimitOptions {
  /** Identificador de la regla (p. ej. "auth-login", "leads"). */
  key: string;
  /** Maximo de peticiones permitidas dentro de la ventana. */
  limit: number;
  /** Duracion de la ventana en milisegundos. */
  windowMs: number;
}

const RATE_LIMIT_META = 'app:rate_limit';

export const RateLimit = (options: RateLimitOptions) => SetMetadata(RATE_LIMIT_META, options);

interface Bucket {
  count: number;
  resetAt: number;
}

/**
 * Guard ligero de rate limiting en memoria por IP + clave de ruta.
 * Pensado para frenar fuerza bruta en login y spam en formularios publicos
 * sin introducir dependencias externas. En test (`NODE_ENV=test`) se omite
 * salvo que se fuerce con `RATE_LIMIT_IN_TESTS=true`.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, Bucket>();
  private lastSweep = Date.now();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (process.env.NODE_ENV === 'test' && process.env.RATE_LIMIT_IN_TESTS !== 'true') {
      return true;
    }

    const options = this.reflector.getAllAndOverride<RateLimitOptions | undefined>(
      RATE_LIMIT_META,
      [context.getHandler(), context.getClass()],
    );
    if (!options) {
      return true;
    }

    const req = context.switchToHttp().getRequest<Request>();
    const now = Date.now();
    this.sweepExpired(now);

    const ip = this.resolveClientIp(req);
    const bucketKey = `${options.key}:${ip}`;
    const existing = this.buckets.get(bucketKey);

    if (!existing || existing.resetAt <= now) {
      this.buckets.set(bucketKey, { count: 1, resetAt: now + options.windowMs });
      return true;
    }

    if (existing.count >= options.limit) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: `Demasiadas solicitudes. Intenta de nuevo en ${retryAfterSec} segundos.`,
          error: 'Too Many Requests',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    existing.count += 1;
    return true;
  }

  private resolveClientIp(req: Request): string {
    const cfIp = req.headers['cf-connecting-ip'];
    if (typeof cfIp === 'string' && cfIp.trim()) {
      return cfIp.trim();
    }
    return req.ip || req.socket?.remoteAddress || 'unknown';
  }

  private sweepExpired(now: number): void {
    if (now - this.lastSweep < 60_000 && this.buckets.size < 2000) {
      return;
    }
    this.lastSweep = now;
    for (const [key, bucket] of this.buckets.entries()) {
      if (bucket.resetAt <= now) {
        this.buckets.delete(key);
      }
    }
  }
}
