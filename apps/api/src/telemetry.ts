import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Controller, Get, Header, Inject, ServiceUnavailableException } from '@nestjs/common';
import { StoryRepository } from './story.repository.js';

export function observe(
  req: IncomingMessage & { route?: { path?: unknown } },
  res: ServerResponse,
  next: () => void
) {
  const start = performance.now();
  const requestId = randomUUID();
  res.setHeader('X-Request-Id', requestId);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  let logged = false;
  function record() {
    if (logged) return;
    logged = true;
    const path = req.route?.path;
    console.log(
      JSON.stringify({
        event: 'http.request',
        service: 'api',
        at: new Date().toISOString(),
        requestId,
        method: ['GET', 'POST', 'PATCH', 'DELETE', 'PUT', 'HEAD', 'OPTIONS'].includes(
          req.method ?? ''
        )
          ? req.method
          : 'other',
        route: typeof path === 'string' && path.startsWith('/api/v1/') ? path : 'unmatched',
        status: res.writableFinished ? res.statusCode : 499,
        durationMs: Math.round(performance.now() - start)
      })
    );
  }
  res.once('finish', record);
  res.once('close', record);
  next();
}

@Controller('api/v1')
export class Readiness {
  constructor(@Inject(StoryRepository) private repository: StoryRepository) {}
  @Get('ready')
  @Header('Cache-Control', 'no-store')
  async check() {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      if (!this.repository.probe) throw Error();
      await Promise.race([
        this.repository.probe(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(Error('timeout')), 2000);
        })
      ]);
      return { status: 'ready' };
    } catch {
      throw new ServiceUnavailableException('Reader unavailable');
    } finally {
      clearTimeout(timer);
    }
  }
}
