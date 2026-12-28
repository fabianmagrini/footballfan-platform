import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DemoAdmission, roles, account } from './roles.mjs';
import { prepare } from './database.mjs';
import { digest } from '../../dist/auth/admission.js';
import postgres from 'postgres';
test('role matrix uses single-use invitations and scoped grants', async () => {
  assert.throws(() => account('owner'));
  const db = postgres(await prepare(), { max: 1 });
  const rollback = new Error('rollback test data');
  try {
    await assert.rejects(
      db.begin(async (tx) => {
        // Reuse the outer transaction so the test leaves no demo identities behind.
        const admission = new DemoAdmission(Object.assign(tx, { begin: (fn) => fn(tx) }));
        for (const role of roles) {
          const { email, id } = account(role);
          const token = await admission.invitation(role);
          let user = id;
          if (token) {
            await tx`insert into ff_identity."user"(id,email,name,"emailVerified") values(${id},${email},${role},true)`;
            await admission.redeem(digest(token), email, user);
            assert.equal(await admission.eligible(digest(token), email, true), false);
          } else [{ id: user }] = await tx`select id from ff_identity."user" where email=${email}`;
          assert.equal((await admission.role(user, 'reader')).role, 'contributor');
          if (role === 'reader') await assert.rejects(admission.role(user, 'community'));
          else
            assert.equal(
              (await admission.role(user, 'community')).role,
              role === 'moderator' ? 'moderator' : 'contributor'
            );
          if (['editor', 'administrator'].includes(role))
            assert.equal((await admission.role(user, 'editorial')).role, role);
          else await assert.rejects(admission.role(user, 'editorial'));
        }
        throw rollback;
      }),
      (err) => err === rollback
    );
  } finally {
    await db.end();
  }
});
