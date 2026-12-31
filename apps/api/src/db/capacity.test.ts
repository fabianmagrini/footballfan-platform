import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { Test } from '@nestjs/testing';
import pg from 'pg';
import postgres from 'postgres';
import request from 'supertest';
import { expect, it, vi } from 'vitest';
import { AppModule } from '../app.module.js';
import { Admission } from '../auth/admission.js';
import { createIdentity } from '../auth/managed.js';
import { identityPool } from '../auth/pool.js';
import { StoryRepository } from '../story.repository.js';
import { inRequest, recordMutation, requestStage, trackRequest } from './request-stage.js';
import { CapacityFilter, classifyCapacity } from './capacity.js';

const refusal = () =>
  Object.assign(new pg.DatabaseError('private role', 0, 'error'), {
    code: '53300',
    severity: 'FATAL'
  });

it('classifies native driver errors without inferring a login stage', () => {
  expect(classifyCapacity(refusal())).toEqual({ driver: 'pg' });
  for (const code of ['53200', '08006', '28P01', '23505']) {
    expect(classifyCapacity(Object.assign(refusal(), { code }))).toBeUndefined();
  }
  for (const error of [
    null,
    { code: '53300' },
    Error('53300'),
    new Error('wrapper', { cause: refusal() })
  ]) {
    expect(classifyCapacity(error)).toBeUndefined();
  }
});

it('returns a private 503 once and allows a fresh read without exposing driver details', async () => {
  const readerVersion = vi.fn().mockRejectedValueOnce(refusal()).mockResolvedValue(randomUUID());
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(StoryRepository)
    .useValue({ readerVersion })
    .compile();
  const app = module.createNestApplication();
  app.use(trackRequest);
  app.useGlobalFilters(new CapacityFilter(app.getHttpAdapter()));
  await app.init();
  try {
    const http = request(app.getHttpServer() as Server);
    const response = await http.get('/api/v1/reader/version').expect(503);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.headers['retry-after']).toBeUndefined();
    expect(response.text).toContain('unknown');
    expect(response.text).not.toMatch(/53300|private role/);
    expect(readerVersion).toHaveBeenCalledTimes(1);
    await http.get('/api/v1/reader/version').expect(200);
    expect(readerVersion).toHaveBeenCalledTimes(2);
    await http.get('/api/v1/search').expect(400);
  } finally {
    await app.close();
  }
});

const url = process.env.TEST_DATABASE_URL;
it.skipIf(!url)(
  'recognises real PostgreSQL login refusals through both clients on disposable loopback',
  async () => {
    const target = new URL(url!);
    expect(['localhost', '127.0.0.1']).toContain(target.hostname);
    expect(target.search + target.hash).toBe('');
    const admin = postgres(target.href, { max: 1 });
    const name = 'capacity_' + randomUUID().replaceAll('-', '');
    target.username = name;
    target.password = randomUUID();
    const api = postgres(target.href, { max: 1, connect_timeout: 3 });
    const identity = identityPool(target.href);
    try {
      // Only generated hex identifiers and UUIDs enter this utility statement.
      await admin.unsafe(
        `CREATE ROLE ${name} LOGIN PASSWORD '${target.password}' CONNECTION LIMIT 0`
      );
      try {
        for (const [driver, connect] of [
          ['postgres.js', () => api`select 1`],
          ['pg', () => identity.query('select 1')]
        ] as const) {
          const error: unknown = await connect().then(
            () => undefined,
            (cause: unknown) => cause
          );
          expect(classifyCapacity(error)).toEqual({ driver });
          expect(error).toMatchObject({ severity: 'FATAL' });
        }
        const service = createIdentity(
          {
            FF_PROFILE: 'personal',
            WEB_ORIGIN: 'https://fixture.example',
            FF_IDENTITY_SECRET: randomUUID(),
            FF_GOOGLE_CLIENT_ID: 'fixture-client',
            FF_GOOGLE_CLIENT_SECRET: randomUUID(),
            SESSION_DATABASE_URL: target.href,
            COMMUNITY_DATABASE_URL: target.href,
            EDITOR_DATABASE_URL: target.href,
            IDENTITY_DATABASE_URL: target.href
          },
          new Admission(api, 'personal'),
          identity
        );
        const result = await service.start().then(
          (response) => response.status,
          (error: unknown) => classifyCapacity(error)?.driver ?? 'wrapped'
        );
        expect(result).toBe('pg');
      } finally {
        await admin`DROP ROLE ${admin(name)}`;
      }
    } finally {
      await Promise.all([admin.end(), api.end(), identity.end()]);
    }
  }
);

it('isolates concurrent requests and never treats uncertain commits as first-login failures', async () => {
  let finish!: () => void;
  const commit = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const db = { begin: () => commit } as unknown as postgres.Sql;
  const operation = () => Promise.resolve();
  const first = inRequest(async () => {
    const pending = recordMutation(db, operation);
    expect(requestStage()).toBe('writing');
    await pending;
    expect(requestStage()).toBe('recorded');
    expect(classifyCapacity(refusal())).not.toHaveProperty('initialRefusal');
    await recordMutation(db, operation);
    expect(requestStage()).toBe('ambiguous');
  });
  await inRequest(async () => {
    expect(requestStage()).toBe('unverified');
    const failed = { begin: () => Promise.reject(refusal()) } as unknown as postgres.Sql;
    await expect(recordMutation(failed, operation)).rejects.toMatchObject({ code: '53300' });
    finish();
    await first;
    expect(requestStage()).toBe('ambiguous');
    expect(classifyCapacity(refusal())).not.toHaveProperty('initialRefusal');
  });
  expect(requestStage()).toBe('unverified');
});
