import { z } from 'zod';

export const evidenceStatusSchema = z.enum([
  'officially_announced',
  'reported',
  'corroborated',
  'speculative',
  'disputed',
  'retracted'
]);

export const storyStateSchema = z.enum([
  'DISCOVERED',
  'CANDIDATE',
  'REVIEW_REQUIRED',
  'READY',
  'PUBLISHED',
  'DEVELOPING',
  'STALE',
  'ARCHIVED',
  'WITHDRAWN'
]);

export const storySourceSchema = z.object({
  id: z.string(),
  publisher: z.string(),
  url: z
    .string()
    .url()
    .refine((value) => {
      try {
        const u = new URL(value);
        return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password;
      } catch {
        return false;
      }
    }),
  role: z.enum(['origin', 'independent', 'derivative', 'denial', 'update', 'context'])
});

export const storySummarySentenceSchema = z.object({
  text: z.string(),
  claimIds: z.array(z.string().trim().min(1)).min(1),
  sourceIds: z.array(z.string().trim().min(1)).min(1)
});

export const developmentSchema = storySummarySentenceSchema.extend({
  text: z.string().trim().min(1),
  at: z.string().datetime(),
  kind: z.enum(['report', 'update', 'correction']),
  status: evidenceStatusSchema
});
const baseStorySchema = z.object({
  indexable: z.literal(true).optional(),
  id: z.string(),
  version: z.number().int().positive(),
  slug: z.string(),
  headline: z.string(),
  category: z.enum(['transfer', 'competition', 'club', 'governance', 'other']),
  evidenceStatus: evidenceStatusSchema,
  state: storyStateSchema,
  lastMaterialUpdateAt: z.string().datetime(),
  firstSeenAt: z.string().datetime().optional(),
  timeline: z.array(developmentSchema).optional(),
  uncertainty: z.array(storySummarySentenceSchema).optional(),
  summary: z.array(storySummarySentenceSchema),
  sources: z.array(storySourceSchema).min(1),
  entities: z.array(z.object({ id: z.string(), type: z.string(), name: z.string() })),
  engagement: z.object({
    upvotes: z.number().int().nonnegative(),
    commentCount: z.number().int().nonnegative()
  }),
  aiAssisted: z.boolean()
});

function resolves(story: z.infer<typeof baseStorySchema>) {
  const first = story.firstSeenAt ? Date.parse(story.firstSeenAt) : -Infinity;
  const last = Date.parse(story.lastMaterialUpdateAt);
  if (first > last) return false;
  let previous = first;
  for (const event of story.timeline ?? []) {
    const time = Date.parse(event.at);
    if (time < previous || time > last) return false;
    previous = time;
  }
  const ids = new Set(story.sources.map((s) => s.id));
  return (
    ids.size === story.sources.length &&
    [...story.summary, ...(story.timeline ?? []), ...(story.uncertainty ?? [])].every((sentence) =>
      sentence.sourceIds.every((id) => ids.has(id))
    )
  );
}
export const storySchema = baseStorySchema.refine(
  resolves,
  'Unresolved or ambiguous source revision'
);
export const publicStorySchema = baseStorySchema
  .extend({ state: z.enum(['PUBLISHED', 'DEVELOPING']) })
  .refine(resolves);
export const feedResponseSchema = z.object({
  snapshotId: z.string(),
  stories: z.array(publicStorySchema),
  nextCursor: z.string().nullable()
});

export type EvidenceStatus = z.infer<typeof evidenceStatusSchema>;
export type StoryState = z.infer<typeof storyStateSchema>;
export type Story = z.infer<typeof storySchema>;
export type FeedResponse = z.infer<typeof feedResponseSchema>;

export const decisionKey = z.string().uuid();
const decisionFields = {
  expectedRevision: z.number().int().positive(),
  reason: z.string().trim().min(1).max(1000)
};
export const decisionSchema = z.discriminatedUnion('action', [
  z.object({ ...decisionFields, action: z.literal('approve') }).strict(),
  z
    .object({
      ...decisionFields,
      action: z.literal('merge'),
      attribution: z.enum(['derivative', 'context', 'denial']).optional(),
      canonicalId: z.string().trim().min(1).max(250),
      canonicalVersion: z.number().int().positive()
    })
    .strict(),
  z.object({ ...decisionFields, action: z.literal('withdraw') }).strict(),
  z.object({ ...decisionFields, action: z.literal('withhold') }).strict(),
  z
    .object({
      ...decisionFields,
      action: z.literal('correct'),
      headline: z.string().trim().min(1).max(250),
      note: z.string().trim().min(1).max(1000),
      claimId: z.string().min(1),
      sourceId: z.string().min(1),
      brief: z.string().trim().min(1).max(1000).optional()
    })
    .strict()
]);
export type Decision = z.infer<typeof decisionSchema>;
export const queueSchema = z.array(
  z.object({
    story: storySchema,
    evidence: z.array(z.object({ claimId: z.string(), sourceId: z.string(), locator: z.string() })),
    candidateId: z.string().optional(),
    eligible: z.boolean()
  })
);
export const historySchema = z.array(
  z.object({
    actor: z.string(),
    version: z.number(),
    action: z.string(),
    reason: z.string(),
    decided_at: z.string()
  })
);

export * from './inputs.js';
export const discussionPage = z.object({
  locked: z.boolean(),
  next: z.string().uuid().nullable(),
  comments: z.array(
    z.object({
      id: z.string().uuid(),
      parentId: z.string().uuid().nullable(),
      body: z.string().nullable(),
      version: z.number(),
      mine: z.boolean(),
      preference: z.enum(['mute', 'block']).nullish(),
      createdAt: z.string()
    })
  )
});
export const moderationQueue = z.array(
  z.object({
    id: z.string().uuid(),
    storyId: z.string(),
    reason: z.string(),
    detail: z.string(),
    original: z.string().nullable(),
    body: z.string().nullable(),
    commentVersion: z.number().nullable(),
    hidden: z.boolean().nullable(),
    locked: z.boolean(),
    resolved: z.boolean(),
    expectedActions: z.number(),
    history: z.array(
      z.object({ actor: z.string(), reason: z.string(), action: z.string(), at: z.string() })
    )
  })
);
export const voteResult = z.object({ voted: z.boolean() });
export const suggestionResult = z.object({
  id: z.string().uuid(),
  state: z.enum(['matched', 'pending', 'accepted', 'declined']),
  reason: z.string().optional(),
  slug: z.string().optional()
});

export * from './proposals.js';

export const readerVersionSchema = z.object({ version: z.string().uuid() }).strict();

export * from './operations.js';

export * from './transition.js';

export const safetyList = z.array(
  z.object({
    id: z.string().uuid(),
    reason: z.string(),
    until: z.string().nullable(),
    detail: z.string().nullable(),
    lift: z.boolean().nullable(),
    decision: z.string().nullable()
  })
);

const explanation = z.string().trim().min(1).max(1000);
export const submissionDecision = z
  .object({ outcome: z.enum(['accepted', 'declined']), reason: explanation })
  .strict();
export const triageList = z.array(
  z.object({ id: z.string().uuid(), url: z.string(), context: z.string() })
);
export const decisionList = z.array(
  submissionDecision.extend({ id: z.string().uuid(), url: z.string(), decided: z.string() })
);

export const voteBursts = z.array(
  z.object({ storyId: z.string(), voters: z.number().int(), computed: z.string() })
);

export const searchText = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/[\p{L}\p{N}]/u)
  .refine((q) => !q.includes('\0'));
export const interestId = z
  .string()
  .trim()
  .min(1)
  .max(180)
  .refine((q) => !q.includes('\0'));
export const followInput = z.object({ frequency: z.enum(['all', 'major', 'mute']) }).strict();
export const preferences = z.array(followInput.extend({ interest: interestId })).max(200);
export type Preferences = z.infer<typeof preferences>;
export function interests(story: Story) {
  return [
    ...story.entities.map((e) => ({
      id: e.id,
      label: e.name,
      kind: e.id === 'australia-women' ? 'national team' : e.type
    })),
    { id: 'topic:' + story.category, label: story.category, kind: 'topic' }
  ];
}
export function followsStory(story: Story, choices: Preferences) {
  const ids = new Set(interests(story).map((i) => i.id));
  const matches = choices.filter((p) => ids.has(p.interest));
  return (
    !matches.some((p) => p.frequency === 'mute') &&
    matches.some(
      (p) =>
        p.frequency === 'all' ||
        story.evidenceStatus === 'officially_announced' ||
        story.evidenceStatus === 'corroborated'
    )
  );
}

export * from './identity.js';
