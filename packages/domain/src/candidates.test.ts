import { it, expect } from 'vitest';
import { candidateLookup, entityResolver, conflictingFixtures } from './candidates.js';
const live = {
  id: 'a',
  headline: 'Club signs striker',
  category: 'transfer',
  entities: [{ type: 'club', id: 'club', name: 'Club' }],
  lastMaterialUpdateAt: '2026-12-21T00:00:00Z',
  evidenceStatus: 'reported'
} as const;
const story = { ...live, entities: [...live.entities] };
const other = { ...story, id: 'b', headline: ' CLUB  signs striker ' };
it('suggests one recent matching event without changing its identity', () => {
  expect(candidateLookup([story])(other)).toBe('a');
  expect(candidateLookup([story, { ...story, id: 'c' }])(other)).toBeUndefined();
});
it('abstains on contradiction, age, unrelated events and conflicting entity IDs', () => {
  const lookup = candidateLookup([story]);
  for (const event of [
    { ...other, headline: 'Club denies signing striker' },
    { ...other, lastMaterialUpdateAt: '2026-12-23T00:00:00Z' },
    { ...other, headline: 'Club releases striker' },
    { ...other, entities: [{ type: 'club', id: 'different', name: 'Club' }] }
  ])
    expect(lookup(event)).toBeUndefined();
});

it('requires an unambiguous entity name and blocks different fixtures', () => {
  const second = {
    ...story,
    id: 'c',
    headline: 'Another event',
    entities: [{ type: 'club', name: 'Club', id: 'second' }]
  };
  expect(entityResolver([story])(' CLUB ')).toBe('club:club');
  expect(entityResolver([story, second])('Club')).toBeUndefined();
  expect(candidateLookup([story, second])(other)).toBeUndefined();
  const match = (id: string) => ({ ...story, entities: [{ type: 'fixture', name: 'Round', id }] });
  expect(conflictingFixtures(match('one'), match('two'))).toBe(true);
  expect(conflictingFixtures(match('one'), match('one'))).toBe(false);
});
