import { decisionKey } from '@footballfan/contracts';

// Only allow manual repeats on routes with server-side deduplication. Account
// closure requires its own confirmation and is never replayed after ambiguity.
function hasReceipt(method: string, path: string) {
  if (!path.startsWith('/api/v1/')) return false;
  const route = path.slice('/api/v1/'.length);
  switch (method) {
    case 'POST':
      return /^(?:submissions|reports|stories\/[^/]+\/comments|notices\/[^/]+\/appeal|admin\/(?:submissions\/[^/]+|appeals\/[^/]+|reports\/[^/]+\/(?:actions|sanction)|stories\/[^/]+\/(?:decisions|proposals|proposal-reviews)))$/.test(
        route
      );
    case 'PATCH':
      return /^comments\/[^/]+$/.test(route);
    case 'PUT':
      return (
        /^comments\/[^/]+\/preference$/.test(route) ||
        /^(?:stories\/[^/]+\/vote|me\/follows\/[^/]+)$/.test(route)
      );
    case 'DELETE':
      return /^(?:stories\/[^/]+\/vote|me\/follows\/[^/]+)$/.test(route);
    default:
      return false;
  }
}

export class UncertainWrite extends Error {
  constructor(recorded = false) {
    super(
      recorded
        ? 'Saved. Refresh to see the result.'
        : 'The result is uncertain. Check the latest activity before submitting again.'
    );
  }
}

// Persist only a digest and an opaque UUID until a definitive response. Keys
// never authorize a request. The server scopes receipts to the authenticated actor.
async function storageKey(input: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return (
    'ff.pending.v1.' +
    Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('')
  );
}

export class Mutations {
  private sending = new Set<string>();

  async send(
    path: string,
    init: RequestInit & { method: string; body?: string },
    suppliedKey?: string
  ) {
    const fingerprint = JSON.stringify([init.method, path, init.body]);
    if (this.sending.has(fingerprint)) throw new UncertainWrite();
    this.sending.add(fingerprint);
    try {
      const slot = await storageKey(fingerprint);
      const prior = sessionStorage.getItem(slot);
      if (prior !== null && !hasReceipt(init.method, path)) throw new UncertainWrite();
      const key = decisionKey.parse(prior ?? suppliedKey ?? crypto.randomUUID());
      // Fail before dispatch if reload recovery cannot be recorded.
      sessionStorage.setItem(slot, key);
      const headers = new Headers(init.headers);
      headers.set('Idempotency-Key', key);
      const response = await fetch(path, { ...init, headers, redirect: 'error' });
      if (response.status >= 500 || response.status === 408) {
        const error: unknown = await response.json().catch(() => null);
        throw new UncertainWrite(
          !!error && typeof error === 'object' && 'outcome' in error && error.outcome === 'recorded'
        );
      }
      const value: unknown = response.ok ? await response.json() : undefined;
      // A denied repeat says nothing about the earlier attempt.
      if ((response.ok || prior === null) && sessionStorage.getItem(slot) === key)
        sessionStorage.removeItem(slot);
      return { response, value };
    } catch (error) {
      throw error instanceof UncertainWrite ? error : new UncertainWrite();
    } finally {
      this.sending.delete(fingerprint);
    }
  }
}
