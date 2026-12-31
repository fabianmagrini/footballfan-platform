import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import postgres from 'postgres';
import { it, expect } from 'vitest';
import { ledger } from './scheduled-monitor.js';

const url = process.env.TEST_DATABASE_URL;
it.skipIf(!url)(
  'serializes two monitor clients, fences stale owners and prunes only resolved records',
  async () => {
    const schema = 'monitor_' + randomUUID().replaceAll('-', '');
    const admin = postgres(url!, { onnotice: () => {}, max: 1 });
    const role = schema + '_client';
    const client = () => postgres(url!, { max: 1, connection: { search_path: schema } });
    const a = client(),
      b = client();
    const job = 'fixture';
    const [clock] = await admin`select date_trunc('minute',now()) t`;
    const minute = Number(clock!.t);
    const d = { job, minute };
    const owner = randomUUID();
    try {
      const source = readFileSync(
        new URL('../../../../infra/observability/personal/ledger.sql', import.meta.url),
        'utf8'
      )
        .replaceAll('ff_monitor', schema)
        // Freeze the server clock five seconds into this minute, including across minute boundaries.
        .replaceAll(
          'clock_timestamp()',
          "(timestamptz '" + new Date(minute + 5000).toISOString() + "')"
        );
      await admin.unsafe(source);
      await admin.unsafe(`create role ${role}; grant usage on schema ${schema} to ${role};
 grant execute on function ${schema}.claim(text,timestamptz,uuid), ${schema}.finish(text,timestamptz,uuid,boolean) to ${role};
 insert into ${schema}.monitor_job values('fixture'); set search_path=${schema}`);
      for (const sql of [a, b]) await sql.unsafe('set role ' + role);
      await expect(a`delete from monitor_run`).rejects.toMatchObject({ code: '42501' });
      await expect(a`select prune('fixture')`).rejects.toMatchObject({ code: '42501' });
      await expect(a`select abandon('fixture',now(),gen_random_uuid())`).rejects.toMatchObject({
        code: '42501'
      });
      const one = ledger(a),
        two = ledger(b);
      await admin.begin(async (tx) => {
        await tx`select * from monitor_job for update`;
        await expect(one.claim(d, owner)).rejects.toMatchObject({ code: '55P03' });
      });
      await expect(
        admin.begin(async (tx) => {
          await tx`select claim('fixture',${new Date(minute)},${owner})`;
          throw Error('rollback');
        })
      ).rejects.toThrow('rollback');
      const other = randomUUID();
      const results = await Promise.all([one.claim(d, owner), two.claim(d, other)]);
      expect(results.sort((x, y) => x.localeCompare(y))).toEqual(['sample', 'unconfirmed']);
      const [row] = await admin`select owner from monitor_run`;
      expect(await one.finish(d, randomUUID(), true)).toBe(false);
      expect(await two.finish(d, String(row!.owner), true)).toBe(true);
      expect(await one.claim(d, owner)).toBe('acknowledge');
      await admin`delete from monitor_run`;
      const old = new Date(minute - 172800000);
      await admin`insert into monitor_run values('fixture',${old},${owner},'running',null),('fixture',${old}::timestamptz-interval '1 minute',${other},'failed',${old})`;
      expect(await one.claim(d, other)).toBe('skip');
      expect(await one.claim(d, other)).toBe('unconfirmed');
      expect((await admin`select prune('fixture') n`)[0]?.n).toBe('1');
      expect(await one.claim({ job, minute: old.getTime() - 60000 }, other)).toBe('reject');
      expect(await two.finish({ job, minute: old.getTime() }, owner, true)).toBe(false);
      expect((await admin`select abandon('fixture',${old},${owner}) ok`)[0]?.ok).toBe(true);
      expect(await one.claim(d, other)).toBe('unconfirmed');
      expect(
        (await admin`select outcome from monitor_run order by minute`).map((r) => String(r.outcome))
      ).toEqual(['abandoned', 'skipped']);
    } finally {
      await Promise.all([a.end(), b.end()]);
      try {
        await admin.unsafe(`drop schema if exists ${schema} cascade; drop role if exists ${role}`);
      } finally {
        await admin.end();
      }
    }
  }
);

import { migrate } from './migrate.js';
import { operationsReader } from './scheduled-monitor.js';
it.skipIf(!url)(
  'takes an independent snapshot with column grants and no application write access',
  async () => {
    const schema = 'ops_' + randomUUID().replaceAll('-', '');
    const admin = postgres(url!, {
      onnotice: () => {},
      max: 1,
      connection: { search_path: schema }
    });
    const reader = postgres(url!, {
      max: 1,
      connection: {
        search_path: schema,
        statement_timeout: 5000,
        default_transaction_read_only: true
      }
    });
    try {
      await admin.unsafe('create schema ' + schema);
      await migrate(admin);
      await admin.unsafe(`create role ${schema}; grant usage on schema ${schema} to ${schema};
 grant select(dead_at) on feed_polls to ${schema};
 grant select(dead_at,dispatched_at,revision_id) on feed_outbox to ${schema};
 grant select(id,observed_at) on source_revisions to ${schema};
 grant select(state) on stories to ${schema};
 grant select(reason,resolved) on reports to ${schema};
 grant select(assessment,usage,created_at) on ai_runs to ${schema}`);
      await reader.unsafe('set role ' + schema);
      const result = await operationsReader(reader)(new AbortController().signal);
      expect(result.sampled_at).toBeInstanceOf(Date);
      expect(result.alerts).toEqual([]);
      await expect(reader`select * from reports`).rejects.toMatchObject({ code: '42501' });
      await expect(reader`delete from reports`).rejects.toThrow();
    } finally {
      await reader.end();
      try {
        await admin.unsafe(
          `drop schema if exists ${schema} cascade; drop role if exists ${schema}`
        );
      } finally {
        await admin.end();
      }
    }
  }
);
