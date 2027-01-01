import { followsStory } from '@footballfan/contracts';
import { Test } from '@nestjs/testing';
import { expect, it } from 'vitest';
import { AppModule } from './app.module.js';
import { orderFeed } from './feed-order.js';
import { AppController } from './app.controller.js';
import { fixtureStory, fixtureReview } from './fixture.js';
import { StoryRepository, type Revision } from './story.repository.js';
import { storyStateSchema } from '@footballfan/contracts';
async function controller(revision: Revision) {
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(StoryRepository)
    .useValue({ current: () => [revision] })
    .compile();
  return module.get(AppController);
}
it.each(storyStateSchema.options)('enforces %s across public reads', async (state) => {
  const story = { ...fixtureStory, state };
  const api = await controller({ review: fixtureReview, story, approvedVersion: 1 });
  const visible = ['PUBLISHED', 'DEVELOPING'].includes(state);
  expect((await api.feed()).stories).toEqual(visible ? [story] : []);
  for (const key of [story.id, story.slug]) {
    if (visible) expect(await api.story(key)).toEqual(story);
    else await expect(api.story(key)).rejects.toThrow('Story not found');
  }
});
it('excludes stale approvals', async () => {
  const api = await controller({ review: fixtureReview, story: fixtureStory, approvedVersion: 0 });
  expect((await api.feed()).stories).toEqual([]);
  await expect(api.story(fixtureStory.slug)).rejects.toThrow();
});

it.each(['claimIds', 'sourceIds'])('rejects invented %s', async (field) => {
  const story = {
    ...fixtureStory,
    summary: fixtureStory.summary.map((s) => ({ ...s, [field]: ['unknown'] }))
  };
  const api = await controller({ story, approvedVersion: 1, review: fixtureReview });
  expect((await api.feed()).stories).toEqual([]);
  await expect(api.story(story.id)).rejects.toThrow();
});
it.each([
  { support: [] },
  { version: 2 },
  { storyId: 'other' },
  { permittedSources: [] },
  { support: fixtureReview.support.map((e) => ({ ...e, locator: '' })) }
])('withholds invalid review %j', async (patch) => {
  const api = await controller({
    story: fixtureStory,
    approvedVersion: 1,
    review: { ...fixtureReview, ...patch }
  });
  expect((await api.feed()).stories).toEqual([]);
});

it('returns only the approved public chronology', async () => {
  const api = await controller({ story: fixtureStory, approvedVersion: 1, review: fixtureReview });
  const result = await api.timeline(fixtureStory.slug);
  expect(result.events).toEqual(fixtureStory.timeline);
  expect(JSON.stringify(result)).not.toContain('locator');
});
it.each([
  { claimIds: ['missing'] },
  { sourceIds: ['missing'] },
  { at: '2027-01-01T00:00:00Z' },
  { at: '2026-12-23T01:00:00Z' }
])('withholds invalid correction %j', async (patch) => {
  const timeline = fixtureStory.timeline!.map((e) =>
    e.kind === 'correction' ? { ...e, ...patch } : e
  );
  const api = await controller({
    story: { ...fixtureStory, timeline },
    approvedVersion: 1,
    review: fixtureReview
  });
  await expect(api.timeline(fixtureStory.id)).rejects.toThrow('Story not found');
  expect((await api.feed()).stories).toEqual([]);
});
it('withholds unsupported uncertainty', async () => {
  const api = await controller({
    story: {
      ...fixtureStory,
      uncertainty: [{ ...fixtureStory.summary[0]!, claimIds: ['unknown'] }]
    },
    approvedVersion: 1,
    review: fixtureReview
  });
  await expect(api.story(fixtureStory.id)).rejects.toThrow();
});

it('combines teams and lets explicit mutes win over overlapping interests', () => {
  const choices = [
    { interest: 'juve', frequency: 'all' as const },
    { interest: 'sydney', frequency: 'major' as const }
  ];
  const club = (id: string) => ({ ...fixtureStory, entities: [{ id, name: id, type: 'club' }] });
  expect(followsStory(club('juve'), choices)).toBe(true);
  expect(followsStory(club('sydney'), choices)).toBe(true);
  expect(followsStory({ ...club('sydney'), evidenceStatus: 'reported' }, choices)).toBe(false);
  expect(
    followsStory(club('juve'), [...choices, { interest: 'topic:competition', frequency: 'mute' }])
  ).toBe(false);
});

it('separates a recent official fixture from a newer rumour and discussion order', () => {
  const latest = {
    ...fixtureStory,
    id: 'newer',
    lastMaterialUpdateAt: '2026-12-23T07:00:00Z',
    category: 'transfer' as const,
    evidenceStatus: 'speculative' as const
  };
  const discussion = { ...latest, id: 'popular', lastMaterialUpdateAt: '2026-12-22T06:00:00Z' };
  const input = [discussion, latest, fixtureStory];
  expect(orderFeed(input, 'top')[0]).toBe(fixtureStory);
  expect(orderFeed(input, 'latest')[0]).toBe(latest);
  expect(orderFeed(input, 'discussed')[0]).toBe(discussion);
});
