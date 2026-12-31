import { createServer } from 'node:http';
import { once } from 'node:events';
import { Subject } from 'rxjs';
import { expect, it, vi } from 'vitest';
import type { ExecutionContext } from '@nestjs/common';
import { Drain } from './drain.js';

it('waits for disconnected work, refuses late handlers and tears down only once', async () => {
  const drain = new Drain();
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const finish = vi.fn(async () => {});
  const task = new Subject<void>();
  const context = {} as ExecutionContext;
  const next = { handle: () => task };
  drain.intercept(context, next).subscribe();
  const closed = once(server, 'close');
  const pending = drain.close(server, finish);
  expect(drain.close(server, finish)).toBe(pending);
  expect(() => drain.intercept(context, next)).toThrow();
  await closed;
  expect(finish).not.toHaveBeenCalled();
  task.complete();
  await pending;
  expect(finish).toHaveBeenCalledTimes(1);
});
it('propagates teardown failure after handler failure', async () => {
  const drain = new Drain();
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  expect(() =>
    drain.intercept({} as ExecutionContext, {
      handle() {
        throw Error('handler');
      }
    })
  ).toThrow('handler');
  await expect(drain.close(server, () => Promise.reject(Error('pool')))).rejects.toThrow('pool');
});
