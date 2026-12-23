import postgres from 'postgres';
import { metrics } from './operations.js';
if (!process.env.OPS_DATABASE_URL) throw Error('Set OPS_DATABASE_URL');
const db = postgres(process.env.OPS_DATABASE_URL, {
  max: 1,
  connect_timeout: 3,
  connection: { statement_timeout: 5000 }
});
try {
  const result = await metrics(db);
  console.log(JSON.stringify(result));
  if (result.alerts.length) process.exitCode = 2;
} catch {
  console.error(JSON.stringify({ event: 'operations.unavailable' }));
  process.exitCode = 1;
} finally {
  await db.end();
}
