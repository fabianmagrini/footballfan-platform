import type { Story } from '@footballfan/contracts';

export const fixtureStory: Story = {
  id: 'story-matildas-window',
  version: 1,
  slug: 'matildas-announce-sydney-window-squad',
  headline: 'Matildas name squad for the Sydney international window',
  category: 'competition',
  evidenceStatus: 'officially_announced',
  state: 'PUBLISHED',
  lastMaterialUpdateAt: '2026-12-23T06:30:00.000Z',
  firstSeenAt: '2026-12-22T22:00:00.000Z',
  timeline: [
    {
      at: '2026-12-23T05:00:00.000Z',
      kind: 'report',
      status: 'officially_announced',
      text: 'Football Australia released the squad list for Sydney.',
      claimIds: ['claim-squad-published'],
      sourceIds: ['revision-fa-1']
    },
    {
      at: '2026-12-23T06:30:00.000Z',
      kind: 'correction',
      status: 'officially_announced',
      text: 'We corrected the location from Melbourne to Sydney after checking the squad announcement.',
      claimIds: ['claim-location'],
      sourceIds: ['revision-fa-1']
    }
  ],
  summary: [
    {
      text: 'Football Australia published the squad for the upcoming international window.',
      claimIds: ['claim-squad-published'],
      sourceIds: ['revision-fa-1']
    }
  ],
  sources: [
    {
      id: 'revision-fa-1',
      publisher: 'Football Australia',
      url: 'https://example.org/football-australia/squad',
      role: 'origin'
    }
  ],
  entities: [{ id: 'australia-women', type: 'national team', name: 'Australia' }],
  engagement: { upvotes: 42, commentCount: 8 },
  aiAssisted: true
};
export const fixtureReview = {
  storyId: 'story-matildas-window',
  version: 1,
  permittedSources: ['revision-fa-1'],
  support: [
    { claimId: 'claim-location', sourceId: 'revision-fa-1', locator: 'fixture:location' },
    { claimId: 'claim-squad-published', sourceId: 'revision-fa-1', locator: 'fixture:paragraph-1' }
  ]
};
