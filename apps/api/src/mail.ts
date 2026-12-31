import { createHmac } from 'node:crypto';
import { mailCommand, mailReceipt, mailStatus } from '@footballfan/contracts/mail';
import type postgres from 'postgres';

export function signInLink(profile: string) {
  return profile === 'personal'
    ? 'https://personal.footballfan.com.au/sign-in'
    : 'https://staging.footballfan.com.au/sign-in';
}

export function mailer(
  db: postgres.Sql,
  salt: string,
  key: string,
  send: typeof fetch,
  profile = 'staging'
) {
  if (salt.length < 32 || !key) throw Error('Missing mail credentials');
  const hash = (to: string) => createHmac('sha256', salt).update(to).digest('hex');
  async function provider(path: string, options: RequestInit) {
    const response = await send('https://api.resend.com/emails' + path, {
      ...options,
      headers: { Authorization: 'Bearer ' + key, ...options.headers },
      redirect: 'error',
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw Error('Mail provider unavailable');
    return response.json() as Promise<unknown>;
  }
  return async (value: unknown) => {
    const cmd = mailCommand.parse(value);
    if (cmd.action === 'suppress') {
      await db`insert into mail_suppression(recipient_hash,reason) values(${hash(cmd.to)},'manual') on conflict do nothing`;
      return 'suppressed';
    }
    if (cmd.action === 'invite') {
      const address = hash(cmd.to);
      await db`insert into transactional_mail(request_id,recipient_hash) values(${cmd.request},${address}) on conflict(request_id) do nothing`;
      return db.begin(async (tx) => {
        const [row] =
          await tx`select *,created_at>now()-interval '23 hours' as fresh from transactional_mail where request_id=${cmd.request} for update`;
        if (!row || row.recipient_hash !== address) throw Error('Request conflict');
        if (row.provider_id) return String(row.event);
        if (!row.fresh) throw Error('Reconcile stale delivery');
        if ((await tx`select 1 from mail_suppression where recipient_hash=${address}`).length)
          return 'suppressed';
        const { id } = mailReceipt.parse(
          await provider('', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Idempotency-Key': cmd.request },
            body: JSON.stringify({
              from: 'Football Fan <invites@footballfan.com.au>',
              to: [cmd.to],
              subject: 'Your private Football Fan invitation',
              text: `Your invitation is ready. Use your approved account on the private network at ${signInLink(profile)}. If you did not expect this invitation, ignore this email.`
            })
          })
        );
        await tx`update transactional_mail set provider_id=${id},event='accepted',updated_at=now() where request_id=${cmd.request}`;
        return 'accepted';
      });
    }
    return db.begin(async (tx) => {
      const [row] = await tx<
        { provider_id: string | null; recipient_hash: string }[]
      >`select * from transactional_mail where request_id=${cmd.request} for update`;
      if (!row?.provider_id) throw Error('No accepted delivery');
      const status = mailStatus.parse(await provider('/' + row.provider_id, { method: 'GET' }));
      if (status.id !== row.provider_id) throw Error('Delivery mismatch');
      if (['bounced', 'complained', 'suppressed'].includes(status.last_event))
        await tx`insert into mail_suppression(recipient_hash,reason) values(${row.recipient_hash},${status.last_event}) on conflict do nothing`;
      await tx`update transactional_mail set event=${status.last_event},updated_at=now() where request_id=${cmd.request}`;
      return status.last_event;
    });
  };
}
