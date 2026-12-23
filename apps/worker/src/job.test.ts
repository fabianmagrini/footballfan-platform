import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import postgres from 'postgres';
import { IdempotentJobRunner } from './job.js';
const migration = readFileSync(new URL('../migrations/001_jobs.sql', import.meta.url), 'utf8');
if (process.env.REQUIRE_DB_TESTS && !process.env.TEST_DATABASE_URL)
  throw Error('Set TEST_DATABASE_URL');
it.each([' ', 'x'.repeat(257)])(
  'rejects invalid job keys before starting work',
  async (idempotencyKey) => {
    const db = postgres('postgres://localhost:1/test');
    try {
      await expect(
        new IdempotentJobRunner(db).run({ id: 'a', idempotencyKey, payload: 1 }, () =>
          Promise.resolve()
        )
      ).rejects.toThrow('Invalid job key');
    } finally {
      await db.end();
    }
  }
);
it.skipIf(!process.env.TEST_DATABASE_URL)(
  'serializes concurrent jobs and survives reconnect and rollback',
  async () => {
    const url = process.env.TEST_DATABASE_URL!;
    const schema = 'test_' + crypto.randomUUID().replaceAll('-', '');
    const admin = postgres(url);
    const connect = () => postgres(url, { connection: { search_path: schema } });
    let db = connect();
    try {
      await admin`create schema ${admin(schema)}`;
      await db.unsafe(migration);
      await db`create table effects(value integer)`;
      const effect = async (value: number, tx: postgres.TransactionSql) => {
        await tx`insert into effects values (${value})`;
      };
      const job = { id: 'a', idempotencyKey: 'one', payload: 1 };
      const runner = new IdempotentJobRunner(db);
      const results = await Promise.all(
        Array.from({ length: 8 }, (_, i) => runner.run({ ...job, id: String(i) }, effect))
      );
      expect(results.filter((r) => r === 'completed')).toHaveLength(1);
      await db.end();
      db = connect();
      const fresh = new IdempotentJobRunner(db);
      expect(await fresh.run(job, effect)).toBe('duplicate');
      const retry = { ...job, idempotencyKey: 'two' };
      await expect(
        fresh.run(retry, async (v, tx) => {
          await effect(v, tx);
          throw Error('abort');
        })
      ).rejects.toThrow('abort');
      expect(await fresh.run(retry, effect)).toBe('completed');
      expect(await db`select * from effects`).toHaveLength(2);
      expect(await db`select * from job_outbox`).toHaveLength(2);
    } finally {
      await db.end();
      await admin`drop schema ${admin(schema)} cascade`;
      await admin.end();
    }
  }
);
