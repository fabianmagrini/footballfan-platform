import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { Controller, Get } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import pg from 'pg';
import postgres from 'postgres';
import request from 'supertest';
import { expect } from 'vitest';
import { CapacityFilter, classifyCapacity } from '../src/db/capacity.js';
import { trackRequest, requestStage } from '../src/db/request-stage.js';

// Test-only, fixed read workload. The first operation in the isolated handler
// is a new physical login. No guard, pool checkout, user query or retry precedes it.
export async function personalDrill(
  url: string,
  authenticatedRead: () => Promise<void>,
  mixed: (checks: () => Promise<void>, limited: string) => Promise<void>
) {
  const target = new URL(url);
  if (
    !['127.0.0.1', 'localhost'].includes(target.hostname) ||
    target.search ||
    target.hash ||
    !['postgres:', 'postgresql:'].includes(target.protocol)
  )
    throw Error('Disposable loopback PostgreSQL required');
  const admin = postgres(url, { max: 1 });
  const roles = ['reader', 'monitor', 'maintenance'].map((kind) => ({
    name: 'drill_' + kind + '_' + randomUUID().replaceAll('-', ''),
    password: randomUUID()
  }));
  const client = (index: number) => {
    const endpoint = new URL(url);
    endpoint.username = roles[index]!.name;
    endpoint.password = roles[index]!.password;
    return new pg.Client({ connectionString: endpoint.href, connectionTimeoutMillis: 2000 });
  };
  async function probe(index: number) {
    const connection = client(index);
    try {
      await connection.connect();
      expect((await connection.query('select 1 as ready')).rows).toEqual([{ ready: 1 }]);
    } finally {
      await connection.end();
    }
  }
  const plan = Object.freeze({ issued: 20, blocked: 10 });
  const attempts: number[] = [];
  const refusals: number[] = [];
  let current = 0;
  class DrillRead {
    async read() {
      const id = current;
      const connection = client(0);
      attempts[id] = (attempts[id] ?? 0) + 1;
      try {
        try {
          await connection.connect();
        } catch (error) {
          if (
            attempts[id] === 1 &&
            requestStage() === 'unverified' &&
            error instanceof pg.DatabaseError &&
            error.severity === 'FATAL' &&
            classifyCapacity(error)?.driver === 'pg'
          )
            refusals.push(id);
          throw error;
        }
        return (await connection.query('select 1 as ready')).rows[0];
      } finally {
        await connection.end();
      }
    }
  }
  Controller()(DrillRead);
  Get()(DrillRead.prototype, 'read', Object.getOwnPropertyDescriptor(DrillRead.prototype, 'read')!);
  const module = await Test.createTestingModule({ controllers: [DrillRead] }).compile();
  const app = module.createNestApplication();
  app.use(trackRequest);
  app.useGlobalFilters(new CapacityFilter(app.getHttpAdapter()));
  const created: string[] = [];
  let protectedSamples = 0;
  async function protectedChecks() {
    await Promise.all([probe(1), probe(2)]);
    protectedSamples++;
  }
  try {
    await app.init();
    const http = request(app.getHttpServer() as Server);
    for (const { name, password } of roles) {
      await admin.unsafe(`CREATE ROLE ${name} LOGIN PASSWORD '${password}' CONNECTION LIMIT 1`);
      created.push(name);
    }
    await protectedChecks();
    const start = performance.now();
    let successes = 0;
    for (current = 0; current < plan.issued; current++) {
      const holder = current === plan.blocked ? client(0) : undefined;
      try {
        if (holder) await holder.connect();
        await protectedChecks();
        const response = await http.get('/').timeout(3000);
        expect(attempts[current]).toBe(1);
        if (holder) {
          expect(refusals).toEqual([current]);
          expect(response.status).toBe(503);
          expect(response.headers['cache-control']).toBe('private, no-store');
          expect(response.headers['retry-after']).toBeUndefined();
          expect(response.body).toEqual({
            statusCode: 503,
            message: 'Service temporarily unavailable',
            outcome: 'unknown'
          });
          await protectedChecks();
        } else {
          expect(response.status).toBe(200);
          expect(response.body).toEqual({ ready: 1 });
          successes++;
        }
      } finally {
        await holder?.end();
      }
    }
    const normal = performance.now();
    const elapsed = () => Math.ceil(performance.now() - normal);
    const [readyMs, readMs] = await Promise.all([
      probe(0).then(elapsed),
      authenticatedRead().then(elapsed),
      protectedChecks()
    ]);
    const recoveryMs = Math.max(readyMs, readMs);
    expect(recoveryMs).toBeLessThanOrEqual(30000);
    expect(successes + refusals.length).toBe(plan.issued);
    expect(refusals.length).toBeLessThanOrEqual(Math.floor(plan.issued / 20));
    process.stdout.write(
      JSON.stringify({
        event: 'personal.drill.local',
        workload: 'select-one',
        windowMs: Math.ceil(normal - start),
        issued: plan.issued,
        successes,
        attempts: attempts.reduce((sum, n) => sum + n, 0),
        protectedSamples,
        refusals: refusals.map((index) => ({
          ordinal: index + 1,
          attempts: attempts[index],
          stage: 'initial-login',
          driver: 'pg',
          code: '53300',
          severity: 'FATAL',
          status: 503
        })),
        readyMs,
        readMs,
        recoveryMs,
        qualified: false
      }) + '\n'
    );
    const limited = new URL(url);
    limited.username = roles[0]!.name;
    limited.password = roles[0]!.password;
    await mixed(protectedChecks, limited.href);
  } finally {
    await app.close();
    try {
      for (const name of created.reverse()) await admin`drop role ${admin(name)}`;
    } finally {
      await admin.end();
    }
  }
}
