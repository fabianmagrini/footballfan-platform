import { createHash } from 'node:crypto';
import { ConflictException, ForbiddenException } from '@nestjs/common';
import type postgres from 'postgres';
import { recordMutation } from '../db/request-stage.js';

type Ack = Record<string, string | number | boolean>;
const hash = (value: string) => createHash('sha256').update(value).digest('hex');

// Only compact acknowledgements belong here. Never persist comment text, report
// details, access tokens or a snapshot of private account state in a receipt.
export function memberWrite<T extends Ack>(
  db: postgres.Sql,
  actor: string,
  key: string,
  input: readonly unknown[],
  perform: (tx: postgres.TransactionSql) => Promise<T>
) {
  return recordMutation(db, async (tx) => {
    const owner = hash(actor);
    // Share the account closure lock, including when a request passed the guard
    // just before another request committed a closure.
    await tx`select pg_advisory_xact_lock(hashtextextended(${actor},1))`;
    if ((await tx`select 1 from closed_accounts where subject_hash=${owner}`).length)
      throw new ForbiddenException();
    const fingerprint = hash(JSON.stringify(input));
    const [saved] = await tx<
      { fingerprint: string; result: T }[]
    >`select fingerprint,result from member_receipts where actor_hash=${owner} and request_id=${key}`;
    if (saved) {
      if (saved.fingerprint !== fingerprint) throw new ConflictException('Key reused');
      return saved.result;
    }
    const result = await perform(tx);
    await tx`insert into member_receipts(actor_hash,request_id,fingerprint,result) values(${owner},${key},${fingerprint},${tx.json(result)})`;
    return result;
  });
}
