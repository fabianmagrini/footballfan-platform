import test from 'node:test';
import assert from 'node:assert/strict';
import { prepare, stop } from './database.mjs';
import postgres from 'postgres';
test('isolated database survives a restart and repeat seeding', async () => {
  const db = postgres(await prepare());
  const [before] = await db`select token from reader_version`;
  await db.end();
  stop();
  const again = postgres(await prepare());
  try {
    const [after] = await again`select token from reader_version`;
    assert.equal(after.token, before.token);
    assert.equal((await again`select id from stories where id='story-matildas-window'`).length, 1);
  } finally {
    await again.end();
  }
});
