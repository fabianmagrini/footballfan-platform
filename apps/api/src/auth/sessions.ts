import { createHash } from 'node:crypto';
import { UnauthorizedException } from '@nestjs/common';
import type postgres from 'postgres';
import type { Surface } from '@footballfan/contracts';
export interface BrowserRequest {
  method: string;
  headers: { authorization?: string; origin?: string; cookie?: string; 'x-ff-session'?: string };
}
export type Purpose = Surface | 'reader';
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

import type { Scope } from './scope.js';
export class Sessions {
  constructor(
    private db?: postgres.Sql,
    readonly scope?: Scope
  ) {}
  async onModuleDestroy() {
    await this.scope?.service.close();
    await this.db?.end();
  }
}
