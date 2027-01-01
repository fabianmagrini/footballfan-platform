import { createHmac } from 'node:crypto';
import {
  GoneException,
  HttpException,
  ForbiddenException,
  UnauthorizedException
} from '@nestjs/common';
import { challengeInput, setupInput } from '@footballfan/contracts/managed';
import { digest } from './admission.js';
import type { ManagedIdentity } from './managed.js';

export async function parent(service: ManagedIdentity, headers: Headers) {
  const current = await service.auth.api.getSession({ headers });
  if (!current?.user.emailVerified || current.session.expiresAt.getTime() <= Date.now())
    throw new UnauthorizedException();
  await service.admission.actor(current.user.id);
  return current;
}
export async function enroll(service: ManagedIdentity, headers: Headers, input: unknown) {
  const parsed = setupInput.safeParse(input);
  const { user, session } = await parent(service, headers);
  if (!parsed.success || user.twoFactorEnabled || Date.now() - session.createdAt.getTime() > 300000)
    throw new ForbiddenException();
  const { db } = service.admission;
  const [ticket] = await db<
    { expires_at: Date }[]
  >`update factor_setup set parent_id=${session.id} where user_id=${user.id} and digest=${digest(parsed.data.ticket)} and parent_id is null and expires_at>now() returning expires_at`;
  if (!ticket) throw new ForbiddenException();
  const result = await service.auth.api.enableTwoFactor({ headers, body: { method: 'totp' } });
  if (result.method !== 'totp') throw new ForbiddenException();
  return { uri: result.totpURI, expiresAt: new Date(ticket.expires_at).toISOString() };
}
export async function factor(
  service: ManagedIdentity,
  headers: Headers,
  input: unknown,
  setup: boolean
) {
  const parsed = challengeInput.safeParse(input);
  const { user, session } = await parent(service, headers);
  if (!parsed.success || !!user.twoFactorEnabled === setup) throw new ForbiddenException();
  const { db } = service.admission;
  const [attempt] = await db<
    { attempts: number }[]
  >`insert into factor_attempts(user_id,attempts) values(${user.id},1)
 on conflict(user_id) do update set
 attempts=case when factor_attempts.window_start<now()-interval '5 minutes' then 1 else factor_attempts.attempts+1 end,
 window_start=case when factor_attempts.window_start<now()-interval '5 minutes' then now() else factor_attempts.window_start end returning attempts`;
  if (!attempt || attempt.attempts > 5) throw new HttpException('Too many attempts', 429);
  if (
    setup &&
    !(
      await db`select 1 from factor_setup where user_id=${user.id} and parent_id=${session.id} and expires_at>now()`
    ).length
  )
    throw new GoneException();
  const code = parsed.data.code;
  const proof = createHmac('sha256', service.secret)
    .update(user.id + ':' + code)
    .digest('hex');
  const [fresh] = await db`insert into factor_uses(user_id,proof) values(${user.id},${proof})
 on conflict(user_id,proof) do update set used_at=now() where factor_uses.used_at<now()-interval '3 minutes' returning user_id`;
  if (!fresh) throw new ForbiddenException();
  const result = await service.auth.api.verifyTOTP({ headers, body: { code }, asResponse: true });
  if (!result.ok) throw new ForbiddenException();
  if (setup) await db`delete from factor_setup where user_id=${user.id}`;
  return { result, session: session.id, user: user.id, at: Math.floor(Date.now() / 1000) };
}
