import { sourceGrant } from '@footballfan/contracts';
import { permittedUrl } from './feed.js';

// These are research candidates, never implicit permission to contact a publisher.
export const inventory = [
  {
    id: 'fixture-fa',
    publisher: 'Football Australia (synthetic example.org)',
    coverage: 'test only',
    status: 'fixture'
  },
  {
    id: 'football-australia',
    publisher: 'Football Australia',
    coverage: 'Australia',
    status: 'pending'
  },
  { id: 'a-leagues', publisher: 'A-Leagues', coverage: 'domestic', status: 'pending' },
  { id: 'premier-league', publisher: 'Premier League', coverage: 'England', status: 'pending' },
  { id: 'serie-a', publisher: 'Lega Serie A', coverage: 'Italy', status: 'pending' },
  { id: 'fifa', publisher: 'FIFA', coverage: 'international', status: 'pending' }
] as const;

export interface FeedPolicy {
  id: string;
  domain: string;
  feed_url: string;
  policy_version: string;
  terms_ref: string;
  method: string;
  allow_ai: boolean;
  allow_summary: boolean;
}
export interface Approval {
  grant: unknown;
  feed: string;
  method: string;
  owner: string;
  reviewedAt: string;
}
export const approvals: ReadonlyArray<Approval> = [];
export function requireRights(source: FeedPolicy, register = approvals, now = Date.now()) {
  const matches = register.filter((entry) => sourceGrant.parse(entry.grant).id === source.id);
  const entry = matches[0];
  if (!entry || matches.length !== 1 || source.method === 'fixture' || source.id === 'fixture-fa')
    throw Error('No unique external grant');
  const grant = sourceGrant.parse(entry.grant);
  const reviewed = Date.parse(entry.reviewedAt);
  const uses = [
    'fetch',
    'headline',
    'links',
    ...(source.allow_ai ? ['ai'] : []),
    ...(source.allow_summary ? ['summary'] : [])
  ];
  if (
    !entry.owner.trim() ||
    !Number.isFinite(reviewed) ||
    reviewed > now ||
    Date.parse(grant.expiresAt) <= now ||
    entry.method !== source.method ||
    entry.feed !== source.feed_url ||
    grant.version !== source.policy_version ||
    grant.domain !== source.domain ||
    grant.terms !== source.terms_ref ||
    uses.some((use) => !grant.approvedUses.some((v) => v === use))
  )
    throw Error('Source rights mismatch');
  permittedUrl(entry.feed, grant.domain);
}
