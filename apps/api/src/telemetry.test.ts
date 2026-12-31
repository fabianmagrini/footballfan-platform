import { Test } from '@nestjs/testing';
import { it, expect, vi } from 'vitest';
import request from 'supertest';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import { observe } from './telemetry.js';
import { AppModule } from './app.module.js';
import { StoryRepository } from './story.repository.js';

it('logs only route templates and distinguishes readiness from liveness', async () => {
  const probe = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(Error('secret'));
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(StoryRepository)
    .useValue({
      probe,
      readerVersion: () => Promise.resolve(crypto.randomUUID()),
      current: () => []
    })
    .compile();
  const app = module.createNestApplication();
  app.use(observe);
  await app.init();
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  try {
    const http = request(app.getHttpServer() as Server);
    await http.get('/api/v1/ready').expect(200);
    await http.get('/api/v1/ready').expect(503);
    await http.get('/api/v1/health').expect(200);
    const res = await http
      .get('/api/v1/stories/secret?email=secret')
      .set('Authorization', 'Bearer secret')
      .set('X-Request-Id', 'secret')
      .expect(404);
    expect(log).toHaveBeenCalledTimes(4);
    const records = JSON.stringify(log.mock.calls);
    expect(records).not.toContain('secret');
    expect(records).toContain('/api/v1/stories/:id');
    expect(records).toContain(String(res.headers['x-request-id']));
  } finally {
    log.mockRestore();
    await app.close();
  }
});

it('keeps process health independent of a simulated 65-second admission hold', async () => {
  const probe = vi.fn().mockResolvedValue(undefined);
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(StoryRepository)
    .useValue({ probe })
    .compile();
  const app = module.createNestApplication();
  let elapsed = 0;
  // Test-only admission simulation. Exercise the actual loopback HTTP handlers.
  app.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (req.url === '/api/v1/ready' && elapsed < 65) {
      res.writeHead(503, { 'Cache-Control': 'no-store' });
      res.end();
      return;
    }
    next();
  });
  await app.init();
  try {
    const http = request(app.getHttpServer() as Server);
    for (; elapsed < 65; elapsed += 5) {
      await http.get('/api/v1/health').expect(200, { status: 'ok' });
      await http.get('/api/v1/ready').expect(503);
    }
    expect(probe).not.toHaveBeenCalled();
    probe.mockRejectedValueOnce(Object.assign(Error('private login detail'), { code: '53300' }));
    const refusal = await http.get('/api/v1/ready').expect(503);
    expect(refusal.text).not.toContain('private login detail');
    expect(refusal.text).not.toContain('53300');
    expect(probe).toHaveBeenCalledTimes(1);
    await http.get('/api/v1/health').expect(200);
    await http.get('/api/v1/ready').expect(200, { status: 'ready' });
    expect(probe).toHaveBeenCalledTimes(2);
  } finally {
    await app.close();
  }
});
