import { it, expect } from 'vitest';
import postgres from 'postgres';
import { migrate } from './db/migrate.js';
import { mailer, signInLink } from './mail.js';
it('pins the invitation link to the selected profile', () => {
  expect(signInLink('personal')).toBe('https://personal.footballfan.com.au/sign-in');
  for (const profile of ['beta', 'production', 'staging'])
    expect(signInLink(profile)).toBe('https://staging.footballfan.com.au/sign-in');
});

const url = process.env.TEST_DATABASE_URL;
it.skipIf(!url)(
  'sends once, reconciles outcomes and durably suppresses without saving the recipient',
  async () => {
    const schema = 'mail_' + crypto.randomUUID().replaceAll('-', '');
    const admin = postgres(url!, { onnotice: () => {} });
    const db = postgres(url!, { connection: { search_path: schema }, onnotice: () => {} });
    await admin`create schema ${admin(schema)}`;
    try {
      await migrate(db);
      let attempts = 0,
        event = 'delivered';
      const request = crypto.randomUUID(),
        id = crypto.randomUUID();
      const invite = { action: 'invite', request, to: 'Friend@example.org' };
      const status = { action: 'status', request };
      const mock: typeof fetch = (path, options) => {
        expect(options?.redirect).toBe('error');
        if (options?.method === 'POST') {
          expect(path).toBe('https://api.resend.com/emails');
          expect(new Headers(options.headers).get('idempotency-key')).toBe(request);
          attempts++;
          return Promise.resolve(
            attempts === 1 ? new Response(null, { status: 503 }) : Response.json({ id })
          );
        }
        expect(path).toBe('https://api.resend.com/emails/' + id);
        return Promise.resolve(Response.json({ id, last_event: event }));
      };
      const mail = mailer(db, 'x'.repeat(32), 'fixture', mock);
      await expect(mail(invite)).rejects.toThrow('unavailable');
      expect(await Promise.all([mail(invite), mail(invite)])).toEqual(['accepted', 'accepted']);
      await expect(mail({ ...invite, to: 'wrong@example.org' })).rejects.toThrow('conflict');
      expect(await mail(status)).toBe('delivered');
      event = 'complained';
      expect(await mail(status)).toBe('complained');
      const retry = mailer(db, 'x'.repeat(32), 'fixture', mock);
      expect(
        await retry({ ...invite, to: 'friend@example.org', request: crypto.randomUUID() })
      ).toBe('suppressed');
      expect(await retry({ action: 'suppress', to: 'other@example.org' })).toBe('suppressed');
      expect(
        await retry({ ...invite, to: 'other@example.org', request: crypto.randomUUID() })
      ).toBe('suppressed');
      await expect(mail({ ...invite, to: 'bad' })).rejects.toThrow();
      event = 'bounced';
      expect(await mail(status)).toBe('bounced');
      event = 'unknown';
      await expect(mail(status)).rejects.toThrow();
      await db`update transactional_mail set created_at=now()-interval '24 hours' where provider_id is null`;
      const [stale] = await db<
        { request_id: string }[]
      >`select request_id from transactional_mail where provider_id is null order by updated_at limit 1`;
      await expect(mail({ ...invite, request: stale!.request_id })).rejects.toThrow();
      expect(attempts).toBe(2);
      expect(JSON.stringify(await db`select * from transactional_mail`)).not.toContain(
        'example.org'
      );
    } finally {
      await db.end();
      await admin`drop schema ${admin(schema)} cascade`;
      await admin.end();
    }
  }
);
