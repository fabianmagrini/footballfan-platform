import { expect, it } from 'vitest';
import { briefProposal, evidencePacket } from '@footballfan/contracts';
import { extractive, evaluate } from './proposals.js';
const packet = evidencePacket.parse({
  storyId: 'story',
  revision: 1,
  sensitive: false,
  entities: ['team'],
  evidence: [
    {
      claimId: 'c',
      sourceId: 's',
      origin: 'o',
      locator: 'headline',
      text: 'Town names its squad',
      role: 'supports',
      official: false,
      policy: '1'
    }
  ]
});
const generate = async () =>
  briefProposal.parse((await extractive.generate(packet, new AbortController().signal)).output);
it('strictly bounds model authority and schema versions', async () => {
  const valid = await generate();
  for (const patch of [
    { schema: 'brief.v2' },
    { publish: true },
    { claims: [] },
    { questions: ['x'.repeat(601)] },
    { claims: [{ ...valid.claims[0], official: true }] }
  ])
    expect(briefProposal.safeParse({ ...valid, ...patch }).success).toBe(false);
  expect(evidencePacket.safeParse({ ...packet, credentials: 'private' }).success).toBe(false);
});
it('abstains without support', async () => {
  await expect(
    extractive.generate({ ...packet, evidence: [] }, new AbortController().signal)
  ).rejects.toThrow();
});

it('binds every statement to a specific permitted claim and locator', async () => {
  const valid = await generate();
  const claim = valid.claims[0]!;
  const check = (patch: object) =>
    evaluate(packet, { ...valid, recommendation: 'ready', ...patch });
  expect(check({}).decision).toBe('ready');
  for (const patch of [
    { entities: ['other'] },
    { status: 'officially_announced' },
    { text: 'Town wins' },
    { citations: [{ sourceId: 's', locator: 'elsewhere' }] },
    { citations: [{ sourceId: 'other', locator: 'headline' }] }
  ]) {
    expect(check({ claims: [{ ...claim, ...patch }] })).toMatchObject({
      decision: 'review',
      supported: 0
    });
  }
  expect(check({ headline: { text: 'Town wins', claimIds: ['c'] } }).decision).toBe('review');
  expect(check({ sentences: [{ text: claim.text, claimIds: ['fake'] }] }).decision).toBe('review');
  expect(check({ claims: [claim, claim] }).decision).toBe('review');
  expect(check({ risks: ['safety'] }).decision).toBe('withhold');
  expect(evaluate(packet, null).decision).toBe('withhold');
});
it('requires independent origins and considers omitted disagreements', async () => {
  const valid = await generate();
  const claim = valid.claims[0]!;
  const proposal = {
    ...valid,
    recommendation: 'ready',
    claims: [
      {
        ...claim,
        status: 'corroborated',
        citations: [...claim.citations, { sourceId: 'b', locator: 'headline' }]
      }
    ]
  };
  const other = { ...packet.evidence[0]!, sourceId: 'b' };
  const run = (patch: object) =>
    evaluate({ ...packet, evidence: [...packet.evidence, { ...other, ...patch }] }, proposal);
  expect(run({}).findings).toContain('shared-origin');
  expect(run({ origin: 'independent' }).decision).toBe('ready');
  expect(run({ role: 'disputes' }).findings).toContain('contested');
  expect(evaluate({ ...packet, sensitive: true }, valid).decision).toBe('withhold');
});
