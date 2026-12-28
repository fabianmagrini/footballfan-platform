import { randomBytes } from 'node:crypto';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { factor, parent } from './factors.js';
import { hash, digest, type Purpose, type BrowserRequest } from './sessions.js';
import type { ManagedIdentity } from './managed.js';

export class Scope {
  constructor(readonly service: ManagedIdentity) {}
  headers(req: BrowserRequest) {
    if (req.method !== 'GET' && req.headers.origin !== this.service.origin)
      throw new ForbiddenException();
    if (req.headers.authorization !== undefined) throw new UnauthorizedException();
    const cookies =
      req.headers.cookie?.split(/;\s*/).filter((v) => v.startsWith('__Secure-ffba.')) ?? [];
    if (new Set(cookies.map((c) => c.split('=')[0])).size !== cookies.length)
      throw new UnauthorizedException();
    return new Headers({ origin: this.service.origin, cookie: cookies.join('; ') });
  }
  async exchange(area: Purpose, req: BrowserRequest, input: unknown) {
    const headers = this.headers(req);
    const { user, session } = await parent(this.service, headers);
    const { db, profile } = this.service.admission;
    const { issuer, subject, role, approved } = await this.service.admission.role(user.id, area);
    let at = Math.floor(session.createdAt.getTime() / 1000);
    if (role !== 'contributor') {
      const evidence = await factor(this.service, headers, input, false);
      if (evidence.session !== session.id || !approved || approved.getTime() > evidence.at * 1000)
        throw new ForbiddenException();
      at = evidence.at;
    }
    const expiry = Math.min(Math.floor(session.expiresAt.getTime() / 1000), at + 900);
    const ttl = expiry - Math.floor(Date.now() / 1000);
    if (ttl <= 0) throw new UnauthorizedException();
    const id = randomBytes(32).toString('base64url');
    const proof = area === 'reader' ? 'reader' : randomBytes(32).toString('base64url');
    await db`delete from browser_sessions where expires_at<=now() or (parent_id=${session.id} and client_id=${area})`;
    await db`insert into browser_sessions(digest,issuer,client_id,profile,surface,subject,role,authenticated_at,expires_at,parent_id)
 values(${hash(id, proof)},${issuer},${area},${profile},${area === 'editorial' ? 'editorial' : 'community'},${subject},${role},to_timestamp(${at}),to_timestamp(${expiry}),${session.id})`;
    return { id, proof: area === 'reader' ? undefined : proof, ttl };
  }
  async resolve(area: Purpose, req: BrowserRequest) {
    const key = digest(req, area);
    const { session, user } = await parent(this.service, this.headers(req));
    const { db, profile } = this.service.admission;
    const { issuer, subject, role, approved } = await this.service.admission.role(user.id, area);
    const [row] =
      await db`select 1 from browser_sessions where digest=${key} and profile=${profile} and parent_id=${session.id} and client_id=${area} and issuer=${issuer} and subject=${subject} and role=${role} and expires_at>now() and authenticated_at>=${approved ?? new Date(0)}`;
    if (!row) throw new UnauthorizedException();
    return { actor: JSON.stringify([issuer, subject]), role };
  }
  async revokeAll(req: BrowserRequest) {
    const headers = this.headers(req);
    const { user } = await parent(this.service, headers);
    const { issuer, subject } = await this.service.admission.actor(user.id);
    await this.service.auth.api.revokeSessions({ headers });
    await this.service.admission
      .db`delete from browser_sessions where issuer=${issuer} and subject=${subject}`;
    return (
      await this.service.auth.api.signOut({ headers, asResponse: true })
    ).headers.getSetCookie();
  }
  async logout(area: Purpose, req: BrowserRequest) {
    const headers = this.headers(req);
    const { db } = this.service.admission;
    if (area === 'reader') {
      const current = await this.service.auth.api.getSession({ headers });
      const out = await this.service.auth.api.signOut({ headers, asResponse: true });
      if (!out.ok) throw new UnauthorizedException();
      if (current) await db`delete from browser_sessions where parent_id=${current.session.id}`;
      return out.headers.getSetCookie();
    }
    await db`delete from browser_sessions where digest=${digest(req, area)} and client_id=${area}`;
    return [];
  }
}
