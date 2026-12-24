import { requestLog, shutdown } from '@footballfan/observability';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Controller, Get, Header, Inject, ServiceUnavailableException } from '@nestjs/common';
import { StoryRepository } from './story.repository.js';

export function observe(
  req: IncomingMessage & { route?: { path?: unknown } },
  res: ServerResponse,
  next: () => void
) {
  const { requestId, finish, run } = requestLog(
    'api',
    req.method,
    req.socket.remoteAddress === '127.0.0.1'
      ? (req.headers.traceparent as string | undefined)
      : undefined
  );
  res.setHeader('X-Request-Id', requestId);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  function record() {
    const path = req.route?.path;
    finish(
      typeof path === 'string' && path.startsWith('/api/v1/') ? path : 'unmatched',
      res.writableFinished ? res.statusCode : 499
    );
  }
  res.once('finish', record);
  res.once('close', record);
  run(next);
}

@Controller('api/v1')
export class Readiness {
  constructor(@Inject(StoryRepository) private repository: StoryRepository) {}
  async onApplicationShutdown() {
    await shutdown();
  }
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
