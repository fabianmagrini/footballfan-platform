import { randomUUID } from 'node:crypto';
import type postgres from 'postgres';
import { metrics } from './operations.js';

export type Delivery = { job: string; minute: number };
type Decision = 'sample' | 'acknowledge' | 'unconfirmed' | 'reject' | 'skip';
type Ledger = {
  claim: (d: Delivery, owner: string) => Promise<Decision>;
  finish: (d: Delivery, owner: string, ok: boolean) => Promise<boolean>;
};

// Private coordination connection with only the reviewed schema on its search path.
export function ledger(db: postgres.Sql): Ledger {
  async function coordinate<T>(action: (sql: postgres.TransactionSql) => Promise<T>) {
    return db.begin('isolation level read committed', async (sql) => {
      await sql`set local lock_timeout='100ms'`;
      await sql`set local statement_timeout='250ms'`;
      return action(sql);
    });
  }
  return {
    claim: ({ job, minute }, owner) =>
      coordinate(async (sql) => {
        const [row] = await sql`select claim(${job},${new Date(minute)},${owner}) result`;
        return row?.result as Decision;
      }),
    finish: ({ job, minute }, owner, ok) =>
      coordinate(async (sql) => {
        const [row] = await sql`select finish(${job},${new Date(minute)},${owner},${ok}) result`;
        return row?.result === true;
      })
  };
}
export function eligible(expected: string, d: Delivery, now: number) {
  return (
    !!expected &&
    d.job === expected &&
    Number.isSafeInteger(now) &&
    Number.isSafeInteger(d.minute) &&
    d.minute >= 0 &&
    d.minute % 60000 === 0 &&
    now >= d.minute &&
    now - d.minute < 30000
  );
}

type Snapshot = Awaited<ReturnType<typeof metrics>>;
type Ports = {
  // The trusted adapter authenticates the caller and derives the job and scheduled UTC minute.
  authenticate: (signal: AbortSignal) => Promise<Delivery | null>;
  ledger: Ledger;
  sample: (signal: AbortSignal) => Promise<Snapshot>;
  publish: (snapshot: Snapshot, signal: AbortSignal) => Promise<boolean>;
};
export const operationsReader = (db: postgres.Sql) => async (signal: AbortSignal) => {
  signal.throwIfAborted();
  return metrics(db);
};

class Deadline extends Error {}
async function bounded<T>(
  parent: AbortSignal,
  ms: number,
  work: (signal: AbortSignal) => Promise<T>
) {
  const signal = AbortSignal.any([parent, AbortSignal.timeout(ms)]);
  signal.throwIfAborted();
  const deadline = performance.now() + ms;
  const timeout = () => rejectTimeout(new Deadline('Monitor deadline'));
  let rejectTimeout: (reason: Error) => void;
  const expiry = new Promise<never>((_, reject) => {
    rejectTimeout = reject;
  });
  signal.addEventListener('abort', timeout, { once: true });
  try {
    const result = await Promise.race([work(signal), expiry]);
    if (signal.aborted || performance.now() >= deadline) throw new Deadline('Monitor deadline');
    return result;
  } finally {
    signal.removeEventListener('abort', timeout);
  }
}

// No HTTP listener or schedule. The caller owns isolated pools and must quarantine timed-out work.
export async function runMonitor(job: string, ports: Ports, clock = Date.now) {
  const budget = AbortSignal.timeout(13000);
  try {
    const d = await bounded(budget, 500, ports.authenticate);
    if (!d || !eligible(job, d, clock())) return 'reject';
    const owner = randomUUID();
    const decision = await bounded(budget, 500, () => ports.ledger.claim(d, owner));
    if (decision !== 'sample') return decision;
    let ok = false;
    let exporting = false;
    try {
      const result = await bounded(budget, 8000, ports.sample);
      const at = Number(result.sampled_at);
      if (!Number.isFinite(at) || at < d.minute || at > clock() || clock() >= d.minute + 45000)
        throw Error('Invalid sample');
      exporting = true;
      ok = (await bounded(budget, 3000, (s) => ports.publish(result, s))) === true;
    } catch (error) {
      // No publication happened on a definite query failure. Quarantine uncertain work.
      if (exporting || budget.aborted || error instanceof Deadline) return 'unconfirmed';
    }
    const confirmed = await bounded(budget, 500, () => ports.ledger.finish(d, owner, ok));
    return confirmed ? (ok ? 'complete' : 'failed') : 'unconfirmed';
  } catch {
    return 'unconfirmed';
  }
}
