import type { Story } from '@footballfan/contracts';

type Event = Pick<
  Story,
  'id' | 'headline' | 'category' | 'entities' | 'lastMaterialUpdateAt' | 'evidenceStatus'
>;
const normal = (value: string) =>
  value.normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ').trim();
const identity = (event: Event) => normal(event.headline) + '\n' + event.category;
const ids = (event: Event) => event.entities.map((e) => e.type + ':' + e.id).sort();

// Resolve only unique, whole names already known to editorial storage.
export function entityResolver(live: Event[]) {
  const names = new Map<string, Set<string>>();
  for (const { entities } of live)
    for (const entity of entities) {
      const name = normal(entity.name);
      if (!name) continue;
      const keys = names.get(name) ?? new Set<string>();
      keys.add(entity.type + ':' + entity.id);
      names.set(name, keys);
    }
  return (name: string) => {
    const keys = names.get(normal(name));
    return keys?.size === 1 ? [...keys][0] : undefined;
  };
}

export function conflictingFixtures(a: Event, b: Event) {
  const fixtures = (event: Event) =>
    event.entities
      .filter((e) => e.type === 'fixture' || e.type === 'match')
      .map((e) => e.id)
      .sort();
  const left = fixtures(a),
    right = fixtures(b);
  return left.length > 0 && right.length > 0 && JSON.stringify(left) !== JSON.stringify(right);
}

// Advisory only. Exact words preserve negations, scores and match dates.
export function candidateLookup(live: Event[]) {
  const resolve = entityResolver(live);
  const byTitle = new Map<string, Event[]>();
  for (const story of live) {
    const key = identity(story);
    const group = byTitle.get(key) ?? [];
    group.push(story);
    byTitle.set(key, group);
  }
  return (incoming: Event) => {
    const group = byTitle.get(identity(incoming));
    if (!group || group.length !== 1) return;
    const match = group[0];
    if (!match || match.id === incoming.id || incoming.evidenceStatus !== match.evidenceStatus)
      return;
    if (
      Math.abs(Date.parse(incoming.lastMaterialUpdateAt) - Date.parse(match.lastMaterialUpdateAt)) >
      86400000
    )
      return;
    if (match.entities.some((e) => resolve(e.name) !== e.type + ':' + e.id)) return;
    if (incoming.entities.length && JSON.stringify(ids(incoming)) !== JSON.stringify(ids(match)))
      return;
    return match.id;
  };
}
