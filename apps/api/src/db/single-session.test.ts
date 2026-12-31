import type postgres from 'postgres';
import { expect, it } from 'vitest';
import { Admission } from '../auth/admission.js';
import { Community } from '../community/community.js';

// Model checkout ownership only. The fixture never evaluates SQL or opens a socket.
function singleSession(...responses: unknown[][]) {
  let occupied = false;
  const db = Object.assign(
    () => {
      throw Error('Unexpected root query');
    },
    {
      async begin(run: (tx: () => unknown[]) => Promise<unknown>) {
        if (occupied) throw Error('Nested checkout');
        occupied = true;
        try {
          return await run(
            Object.assign(
              () => {
                const rows = responses.shift();
                if (!rows) throw Error('Unexpected query');
                return rows;
              },
              { json: (result: unknown) => result }
            )
          );
        } finally {
          occupied = false;
        }
      }
    }
  ) as unknown as postgres.Sql;
  return { db, responses };
}

it('reuses the transaction for the nested suggestion lookup and decision', async () => {
  const { db, responses } = singleSession(
    [],
    [],
    [], // Closure lock, open account and missing receipt.
    [{ owner_id: 'reader' }],
    [{ url: 'https://example.org' }],
    [],
    [],
    [],
    []
  );
  await expect(
    new Community(db, true).decideSuggestion(
      'staff',
      'id',
      'declined',
      'duplicate',
      crypto.randomUUID()
    )
  ).resolves.toEqual({ outcome: 'declined' });
  expect(responses).toHaveLength(0);
});

it('keeps invitation redemption and seat checks on the session transaction', async () => {
  const { db, responses } = singleSession(
    [{ account_id: 'fixture' }],
    [{}],
    [],
    [{ n: 1 }],
    [],
    []
  );
  await new Admission(db, 'personal').redeem('fixture', 'friend@example.org', 'user');
  expect(responses).toHaveLength(0);
});

it('detects a second checkout while the only session is occupied', async () => {
  const { db } = singleSession();
  await expect(db.begin(() => db.begin(() => Promise.resolve(1)))).rejects.toThrow(
    'Nested checkout'
  );
});
