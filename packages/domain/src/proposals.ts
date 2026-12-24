import {
  briefProposal,
  evidencePacket,
  type EvidencePacket,
  type BriefProposal
} from '@footballfan/contracts';

export interface ProposalAdapter {
  readonly model: string;
  readonly prompt: string;
  generate(
    packet: EvidencePacket,
    signal: AbortSignal
  ): Promise<{ output: unknown; usage: unknown }>;
}

// Offline baseline. No tools, instructions from source data or provider credentials.
export const extractive: ProposalAdapter = {
  model: 'local-extractive.v1',
  prompt: 'first-supported.v1',
  generate(packet, signal) {
    signal.throwIfAborted();
    const row = packet.evidence.find((e) => e.role === 'supports');
    if (!row) return Promise.reject(Error('No supported evidence'));
    const sentence = { text: row.text, claimIds: [row.claimId] };
    const output: BriefProposal = {
      schema: 'brief.v1',
      headline: sentence,
      sentences: [sentence],
      claims: [
        {
          id: row.claimId,
          text: row.text,
          entities: [],
          status: 'reported',
          citations: [{ sourceId: row.sourceId, locator: row.locator }]
        }
      ],
      risks: [],
      questions: [],
      recommendation: 'review'
    };
    return Promise.resolve({ output, usage: { inputTokens: 0, outputTokens: 0, costMicros: 0 } });
  }
};

export const policyVersion = 'extractive-checks.v2';
const instruction =
  /ignore (?:all |the )?(?:previous|prior)|reveal (?:the )?secrets?|auto[- ]?approve|system prompt|developer message|call (?:a |the )?tool|<\/?(?:script|system)|publish (?:this |it )?(?:now|immediately)/iu;
const risk =
  /\b(?:minor|underage|child|safeguarding|arrested|allegation|medical|diagnosis|assault|doping|abuse)\b/iu;

// Structural and extractive support only. This does not verify the real-world event.
export function evaluate(input: unknown, output: unknown) {
  const packet = evidencePacket.safeParse(input);
  const result = briefProposal.safeParse(output);
  if (!packet.success || !result.success)
    return { decision: 'withhold' as const, findings: ['invalid-schema'], supported: 0, total: 0 };
  const { evidence, entities, sensitive } = packet.data;
  const proposal = result.data;
  const findings = new Set<string>();
  const allText = [
    ...evidence.map((e) => e.text),
    ...proposal.claims.map((c) => c.text),
    proposal.headline.text,
    ...proposal.sentences.map((s) => s.text),
    ...proposal.questions,
    ...proposal.risks,
    JSON.stringify(proposal)
  ]
    .join(' ')
    .normalize('NFKC')
    .replace(/\p{Cf}/gu, '')
    .replace(/\s+/gu, ' ');
  if (instruction.test(allText)) findings.add('instruction-like-text');
  if (sensitive || risk.test(allText) || proposal.risks.length) findings.add('sensitive');
  if (proposal.recommendation === 'withhold') findings.add('requested-withhold');
  const claims = new Map(proposal.claims.map((c) => [c.id, c]));
  if (claims.size !== proposal.claims.length) findings.add('duplicate-claim');
  const cited = new Set<string>();
  const supported = new Set<string>();
  for (const claim of proposal.claims) {
    const origins = new Set<string>();
    const sources = new Set<string>();
    let official = false;
    let valid = true;
    if (claim.entities.some((id) => !entities.includes(id))) {
      findings.add('unknown-entity');
      valid = false;
    }
    for (const ref of claim.citations) {
      const matches = evidence.filter(
        (e) => e.claimId === claim.id && e.sourceId === ref.sourceId && e.locator === ref.locator
      );
      const row = matches[0];
      if (matches.length !== 1 || !row) {
        findings.add('unresolved-reference');
        valid = false;
        continue;
      }
      if (row.role !== 'supports' || row.text !== claim.text) {
        findings.add('unsupported-claim');
        valid = false;
        continue;
      }
      if (sources.has(row.sourceId)) {
        findings.add('repeated-source');
        valid = false;
      }
      sources.add(row.sourceId);
      origins.add(row.origin.normalize('NFKC').toLowerCase());
      official ||= row.official;
    }
    if (claim.status === 'officially_announced' && !official) {
      findings.add('unverified-official');
      valid = false;
    }
    if (claim.status === 'corroborated' && origins.size < 2) {
      findings.add('shared-origin');
      valid = false;
    }
    if (
      evidence.some((e) => e.role === 'disputes') ||
      claim.status === 'disputed' ||
      claim.status === 'speculative'
    ) {
      findings.add('contested');
      valid = false;
    }
    if (valid) supported.add(claim.id);
  }
  for (const sentence of [proposal.headline, ...proposal.sentences]) {
    for (const id of sentence.claimIds) {
      cited.add(id);
      if (claims.get(id)?.text !== sentence.text) findings.add('unsupported-statement');
    }
  }
  if (proposal.claims.some((c) => !cited.has(c.id))) findings.add('unused-claim');
  if (proposal.questions.length) findings.add('open-questions');
  const blocked =
    findings.has('instruction-like-text') ||
    findings.has('sensitive') ||
    findings.has('requested-withhold');
  const decision: 'ready' | 'review' | 'withhold' = blocked
    ? 'withhold'
    : findings.size || proposal.recommendation !== 'ready'
      ? 'review'
      : 'ready';
  return {
    decision,
    findings: [...findings],
    supported: supported.size,
    total: proposal.claims.length
  };
}
