import type postgres from 'postgres';
export interface Job<T> {
  id: string;
  idempotencyKey: string;
  payload: T;
}

// Only effects issued through tx participate in the replay guarantee.
export class IdempotentJobRunner {
  constructor(private readonly db: postgres.Sql) {}
  async run<T>(job: Job<T>, handler: (payload: T, tx: postgres.TransactionSql) => Promise<void>) {
    if (!job.idempotencyKey.trim() || job.idempotencyKey.length > 256)
      throw new Error('Invalid job key');
    return this.db.begin(async (tx) => {
      const inserted =
        await tx`insert into job_receipts (job_key) values (${job.idempotencyKey}) on conflict do nothing returning job_key`;
      if (!inserted.length) return 'duplicate';
      await handler(job.payload, tx);
      await tx`insert into job_outbox (job_key,delivery_id) values (${job.idempotencyKey},${job.id})`;
      return 'completed';
    });
  }
}
