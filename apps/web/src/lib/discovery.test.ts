import { it, expect } from 'vitest';
import { suggestion } from './discovery';
import { reconcile } from './visits';
it('suggests one edit without broadening unrelated searches', () => {
  for (const q of ['Austrlia', 'Austraila', 'Australie', 'Australlia'])
    expect(suggestion(q, ['Australia'])).toBe('Australia');
  for (const q of ['Australia', 'a', 'Rovers'])
    expect(suggestion(q, ['Australia'])).toBeUndefined();
});
it('distinguishes first visit, material change and withdrawal without retaining text', () => {
  const old = { id: 'demo', version: 1, lastMaterialUpdateAt: 'then', headline: 'do not persist' };
  const first = reconcile([old]);
  expect(first.unread.size).toBe(0);
  expect(JSON.stringify(first.next)).not.toContain(old.headline);
  expect(reconcile([old], first.next).unread.size).toBe(0);
  expect(reconcile([{ ...old, version: 2 }], first.next).unread.has(old.id)).toBe(true);
  expect(Object.keys(reconcile([], first.next).next)).toEqual([]);
});
