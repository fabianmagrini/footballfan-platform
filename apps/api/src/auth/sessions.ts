import type { Community } from '../community/community.js';
import { createHash, randomBytes } from 'node:crypto';
import {
  ForbiddenException,
  UnauthorizedException,
  ServiceUnavailableException
} from '@nestjs/common';
import type postgres from 'postgres';
import type { Surface } from '@footballfan/contracts';
import type { Identity, IdentityProvider } from './identity.js';

export interface BrowserRequest {
  method: string;
  headers: { authorization?: string; origin?: string; cookie?: string; 'x-ff-session'?: string };
}
export function checkOrigin(req: BrowserRequest) {
  const origin = process.env.WEB_ORIGIN;
  if (!origin?.startsWith('https://') || origin !== req.headers.origin)
    throw new ForbiddenException();
}
export type Purpose = Surface | 'reader';
const surfaceFor = (area: Purpose) => (area === 'reader' ? 'community' : area);
export function cookieName(area: Purpose) {
  return '__Host-ff-' + area;
}
export function digest(req: BrowserRequest, area: Purpose) {
  const name = cookieName(area) + '=';
  const matches = req.headers.cookie?.split(/;\s*/).filter((part) => part.startsWith(name)) ?? [];
  const id = matches[0]?.slice(name.length);
  const proof = req.headers['x-ff-session'];
  const valid = /^[\w-]{43}$/;
  if (matches.length !== 1 || !id || !valid.test(id)) throw new UnauthorizedException();
  if (area === 'reader') return hash(id, 'reader');
  if (!proof || !valid.test(proof)) throw new UnauthorizedException();
  return hash(id, proof);
}
export const hash = (id: string, proof: string) =>
  createHash('sha256')
    .update(id + '.' + proof)
    .digest('hex');
const profile = () => process.env.FF_PROFILE ?? 'local';
import type { Scope } from './scope.js';
export class Sessions {
  constructor(
    private db?: postgres.Sql,
    readonly scope?: Scope
  ) {}
  async onModuleDestroy() {
    await this.db?.end();
  }
  private storage() {
    if (!this.db) throw new ServiceUnavailableException();
    return this.db;
  }
  private async requireGrant(
    config: IdentityProvider,
    identity: { subject: string; role: string; authenticatedAt: number | null }
  ) {
    if (identity.role === 'contributor') return;
    if (!identity.authenticatedAt) throw new ForbiddenException();
    const subject = createHash('sha256')
      .update(JSON.stringify([config.issuer, identity.subject]))
      .digest('hex');
    const [grant] = await this.storage()`select 1 from identity_grants
        where profile=${profile()} and subject_hash=${subject} and role=${identity.role}
          and revoked_at is null and approved_at<=to_timestamp(${identity.authenticatedAt})
          and not exists(select 1 from closed_accounts where subject_hash=${subject})`;
    if (!grant) throw new ForbiddenException();
  }
  async exchange(
    config: IdentityProvider,
    area: Purpose,
    req: BrowserRequest,
    community: Community | null
  ) {
    checkOrigin(req);
    const identity = await config.verify(
      area === 'reader' ? 'community' : area,
      req.headers.authorization
    );
    await this.requireGrant(config, identity);
    if (area !== 'editorial') {
      if (!community) throw new ServiceUnavailableException();
      await community.requireOpen(JSON.stringify([config.issuer, identity.subject]));
    }
    return this.issue(config, area, identity);
  }
  private async issue(config: IdentityProvider, area: Purpose, identity: Identity) {
    const db = this.storage();
    const id = randomBytes(32).toString('base64url'),
      proof = area === 'reader' ? 'reader' : randomBytes(32).toString('base64url');
    const ttl = identity.expiry - Math.floor(Date.now() / 1000);
    if (ttl <= 0) throw new UnauthorizedException();
    await db`delete from browser_sessions where expires_at<=now()`;
    await db`insert into browser_sessions(digest,issuer,client_id,profile,surface,subject,role,authenticated_at,expires_at)
 values(${hash(id, proof)},${config.issuer},${config.clientId},${profile()},${surfaceFor(area)},${identity.subject},${identity.role},to_timestamp(${identity.authenticatedAt}),to_timestamp(${identity.expiry}))`;
    return { id, proof: area === 'reader' ? undefined : proof, ttl };
  }
  async resolve(config: IdentityProvider, area: Purpose, req: BrowserRequest) {
    if (area !== 'reader' && req.headers.authorization !== undefined) {
      if (!config.allowBearer) throw new UnauthorizedException();
      const identity = await config.verify(area, req.headers.authorization);
      await this.requireGrant(config, identity);
      return identity;
    }
    if (req.method !== 'GET') checkOrigin(req);
    const key = digest(req, area);
    const [row] = await this.storage()<
      { subject: string; role: string; authenticatedAt: number | null }[]
    >`select subject,role,extract(epoch from authenticated_at)::float8 as "authenticatedAt" from browser_sessions where digest=${key} and issuer=${config.issuer} and client_id=${config.clientId} and profile=${profile()} and surface=${surfaceFor(area)} and expires_at>now()`;
    if (!row) throw new UnauthorizedException();
    await this.requireGrant(config, row);
    return { subject: row.subject, role: row.role };
  }
  async revoke(req: BrowserRequest, area: Purpose) {
    checkOrigin(req);
    const key = digest(req, area);
    const deleted =
      await this.storage()`delete from browser_sessions where digest=${key} and surface=${surfaceFor(area)} returning digest`;
    if (!deleted.length) throw new UnauthorizedException();
  }
}
