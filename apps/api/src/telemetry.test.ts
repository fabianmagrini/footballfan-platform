import { Test } from '@nestjs/testing';
import { it, expect, vi } from 'vitest';
import request from 'supertest';
import type { Server } from 'node:http';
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
