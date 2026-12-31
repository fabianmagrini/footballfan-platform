import type postgres from 'postgres';
import { AsyncLocalStorage } from 'node:async_hooks';
import type { IncomingMessage, ServerResponse } from 'node:http';

type Stage = 'unverified' | 'writing' | 'recorded' | 'ambiguous';
const requests = new AsyncLocalStorage<{ stage: Stage }>();

// Start before guards. A GET can consume OAuth state and a guard can charge quota.
// Do not infer a clean login or a rollback from the HTTP method.
export function trackRequest(_req: IncomingMessage, _res: ServerResponse, next: () => void) {
  inRequest(next);
}

export function inRequest<T>(run: () => T) {
  return requests.run({ stage: 'unverified' }, run);
}

export function requestStage(): Stage {
  return requests.getStore()?.stage ?? 'unverified';
}

// Only wrap the authoritative operation. A resolved transaction either committed
// its write or verified the caller's existing receipt under the same lock.
export async function recordMutation<T>(
  db: postgres.Sql,
  operation: (tx: postgres.TransactionSql) => Promise<T>
) {
  const state = requests.getStore();
  if (!state) return db.begin(operation);
  // A single receipt cannot establish the outcome of multiple transactions.
  state.stage = state.stage === 'unverified' ? 'writing' : 'ambiguous';
  try {
    const result = await db.begin(operation);
    if (state.stage === 'writing') state.stage = 'recorded';
    return result;
  } catch (error) {
    state.stage = 'ambiguous';
    throw error;
  }
}
