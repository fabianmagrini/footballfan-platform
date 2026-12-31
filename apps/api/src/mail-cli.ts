import { readFileSync } from 'node:fs';
import postgres from 'postgres';
import { databaseTransport } from '@footballfan/config';
import { mailer } from './mail.js';

if (process.env.FF_SPEND_HOLD === 'true') process.exit(0);
async function run() {
  const {
    MAIL_DATABASE_URL: url,
    FF_MAIL_ENABLED,
    FF_PROFILE,
    MAIL_HMAC_KEY,
    RESEND_API_KEY
  } = process.env;
  if (
    FF_MAIL_ENABLED !== 'true' ||
    !url ||
    !FF_PROFILE ||
    FF_PROFILE === 'local' ||
    !MAIL_HMAC_KEY ||
    !RESEND_API_KEY
  )
    throw Error();
  const db = postgres(url, { ...databaseTransport(url), max: 1, connect_timeout: 5 });
  try {
    const mail = mailer(db, MAIL_HMAC_KEY, RESEND_API_KEY, fetch, FF_PROFILE);
    console.log(await mail(JSON.parse(readFileSync(0, 'utf8'))));
  } finally {
    await db.end();
  }
}
await run().catch(() => {
  console.error(
    'Mail operation unavailable. Check configuration and reconcile the request before retrying.'
  );
  process.exitCode = 1;
});
