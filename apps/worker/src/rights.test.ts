import { it, expect } from 'vitest';
import { requireRights, inventory, approvals } from './rights.js';
const source = {
  id: 'test',
  domain: 'news.example',
  feed_url: 'https://news.example/feed',
  method: 'rss',
  terms_ref: 'fixture-only',
  policy_version: '1',
  allow_ai: false,
  allow_summary: false
};
const grant = {
  id: 'test',
  domain: source.domain,
  terms: source.terms_ref,
  version: '1',
  approvedUses: ['fetch', 'links', 'headline'],
  expiresAt: '2030-01-01T00:00:00Z',
  retentionDays: 7,
  revocationTest: 'fixture'
};
const entry = {
  grant,
  owner: 'fixture',
  reviewedAt: '2026-01-01T00:00:00Z',
  feed: source.feed_url,
  method: 'rss'
};
const now = Date.parse('2026-02-01T00:00:00Z');
it('has a complete, disabled initial inventory', () => {
  expect(new Set(inventory.map((row) => row.id)).size).toBe(inventory.length);
  expect(approvals).toHaveLength(0);
  for (const { id } of inventory) expect(() => requireRights({ ...source, id })).toThrow();
});
it('requires a unique current grant and exact registry match', () => {
  requireRights(source, [entry], now);
  for (const patch of [
    { allow_ai: true },
    { allow_summary: true },
    { terms_ref: 'new' },
    { policy_version: '2' },
    { domain: 'other.example' },
    { feed_url: 'https://news.example/other' },
    { method: 'api' }
  ])
    expect(() => requireRights({ ...source, ...patch }, [entry], now)).toThrow();
  for (const rows of [
    [entry, entry],
    [{ ...entry, owner: '' }],
    [{ ...entry, grant: { ...grant, approvedUses: ['links'] } }]
  ])
    expect(() => requireRights(source, rows, now)).toThrow();
  expect(() => requireRights(source, [entry], Date.parse(grant.expiresAt))).toThrow();
});
