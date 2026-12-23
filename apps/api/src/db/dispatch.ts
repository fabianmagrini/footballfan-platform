import postgres from 'postgres';
import { deliver } from './delivery.js';
if (!process.env.DATABASE_URL) throw Error('DATABASE_URL required');
const db = postgres(process.env.DATABASE_URL);
try {
  for (let i = 0; i < 100; i++) {
    const result = await deliver(db);
    if (result === 'idle') break;
    console.log(JSON.stringify({ event: 'feed.delivery', result }));
    if (result !== 'delivered') process.exitCode = 1;
  }
} finally {
  await db.end();
}
