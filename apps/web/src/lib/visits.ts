import type { Story } from '@footballfan/contracts';
type Revision = Pick<Story, 'id' | 'version' | 'lastMaterialUpdateAt'>;
const key = 'ff.reader.visits.v1';
type Seen = Record<string, string>;
function stamp(s: Revision) {
  return s.version + '@' + s.lastMaterialUpdateAt;
}
export function reconcile(current: Revision[], previous?: Seen) {
  const next = Object.create(null) as Seen;
  const unread = new Set<string>();
  for (const s of current) {
    const value = previous && Object.hasOwn(previous, s.id) ? previous[s.id] : undefined;
    if (previous && value !== stamp(s)) unread.add(s.id);
    next[s.id] = previous ? (value ?? '') : stamp(s);
  }
  return { next, unread };
}
function read(): Seen | undefined {
  const raw = localStorage.getItem(key);
  if (!raw) return;
  const value: unknown = JSON.parse(raw);
  if (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.values(value).every((v) => typeof v === 'string')
  )
    return value as Seen;
}
export function developments(current: Revision[]) {
  try {
    const { next, unread } = reconcile(current, read());
    localStorage.setItem(key, JSON.stringify(next));
    return unread;
  } catch {
    return new Set<string>();
  }
}
export function markRead(story: Revision) {
  try {
    const previous = read();
    if (previous)
      localStorage.setItem(key, JSON.stringify({ ...previous, [story.id]: stamp(story) }));
  } catch {
    /* Reader access never depends on storage. */
  }
}
