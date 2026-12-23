import { describe, expect, it } from 'vitest';
import { canTransitionStory } from './story-lifecycle.js';
import { rankStory } from './ranking.js';
import { canonicalisePublicUrl } from './url-policy.js';

describe('story lifecycle', () => {
  it('requires review before a discovered story can publish', () => {
    expect(canTransitionStory('DISCOVERED', 'PUBLISHED')).toBe(false);
    expect(canTransitionStory('READY', 'PUBLISHED')).toBe(true);
  });
});

describe('ranking', () => {
  it('decays as a story becomes stale', () => {
    const base = {
      editorialSignificance: 1,
      independentSourceSignal: 1,
      officialMaterialUpdate: 1,
      validVoteSignal: 0.5,
      meaningfulReplySignal: 0.5,
      novelty: 1
    };
    expect(rankStory({ ...base, hoursSinceMaterialUpdate: 1 })).toBeGreaterThan(
      rankStory({ ...base, hoursSinceMaterialUpdate: 48 })
    );
  });
  it('bounds editorial intervention', () => {
    const base = {
      editorialSignificance: 0,
      independentSourceSignal: 0,
      officialMaterialUpdate: 0,
      validVoteSignal: 0,
      meaningfulReplySignal: 0,
      novelty: 0,
      hoursSinceMaterialUpdate: 0
    };
    expect(rankStory({ ...base, editorialBoost: 100 })).toBe(0.15);
  });
});

describe('URL policy', () => {
  it('removes tracking while preserving semantic parameters', () => {
    expect(canonicalisePublicUrl('https://EXAMPLE.org/news/?utm_source=x&article=4#top')).toBe(
      'https://example.org/news?article=4'
    );
  });
  it.each([
    'http://localhost/a',
    'http://127.0.0.1/a',
    'http://192.168.1.2/a',
    'file:///etc/passwd'
  ])('rejects unsafe destination %s', (url) => expect(() => canonicalisePublicUrl(url)).toThrow());
});
