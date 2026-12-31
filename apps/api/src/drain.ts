import {
  ServiceUnavailableException,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor
} from '@nestjs/common';
import type { Server } from 'node:http';
import { finalize } from 'rxjs';

// HTTP close alone can precede completion of a disconnected caller's transaction.
// Keep the pools available until subscribed Nest handlers also settle.
export class Drain implements NestInterceptor {
  private active = 0;
  private idle?: () => void;
  private closing?: Promise<void>;
  get draining() {
    return this.closing !== undefined;
  }
  intercept(_context: ExecutionContext, next: CallHandler) {
    if (this.draining) throw new ServiceUnavailableException();
    this.active++;
    const release = () => {
      if (--this.active === 0) this.idle?.();
    };
    try {
      return next.handle().pipe(finalize(release));
    } catch (error) {
      release();
      throw error;
    }
  }
  close(server: Server, shutdown: () => Promise<void>) {
    this.closing ??= Promise.resolve().then(async () => {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve()))
      );
      if (this.active > 0)
        await new Promise<void>((resolve) => {
          this.idle = resolve;
        });
      await shutdown();
    });
    return this.closing;
  }
}

export function installDrain(drain: Drain, server: Server, shutdown: () => Promise<void>) {
  function stop() {
    if (drain.draining) return;
    const fail = () => {
      console.error(JSON.stringify({ event: 'personal.drain.failed', service: 'api' }));
      process.exit(1);
    };
    const deadline = setTimeout(fail, 8000);
    void drain.close(server, shutdown).then(() => {
      clearTimeout(deadline);
      console.info(JSON.stringify({ event: 'personal.drain.closed', service: 'api' }));
    }, fail);
  }
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}
