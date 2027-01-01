import { interests, type Story } from '@footballfan/contracts';
export const storageKey = 'footballfan.interests.v1';
export function teamLabels(stories: Story[]) {
  return [
    ...new Set(
      stories
        .flatMap(interests)
        .filter((x) => ['national team', 'club', 'competition', 'person'].includes(x.kind))
        .map((x) => x.label)
    )
  ];
}
export function suggestion(q: string, names: string[]) {
  const query = q.trim().toLowerCase();
  if (query.length < 4) return;
  return names.find((name) => {
    const target = name.toLowerCase();
    if (Math.abs(query.length - target.length) > 1 || query === target) return false;
    for (let i = 0; i < Math.max(target.length, query.length); i++) {
      const remove = (s: string) => s.slice(0, i) + s.slice(i + 1);
      if (
        remove(query) === target ||
        remove(target) === query ||
        remove(query) === remove(target) ||
        query.slice(0, i) +
          query
            .slice(i, i + 2)
            .split('')
            .reverse()
            .join('') +
          query.slice(i + 2) ===
          target
      )
        return true;
    }
    return false;
  });
}
