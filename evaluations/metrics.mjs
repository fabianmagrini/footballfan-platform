import { holdoutSchema } from '../packages/contracts/dist/index.js';
import { extractive, policyVersion } from '../packages/domain/dist/index.js';

// Wilson interval for binomial proportions. Never treat an empty sample as perfect.
function rate(successes, n) {
  if (!n) return { n, value: null, interval95: null };
  const value = successes / n,
    z = 1.96,
    scale = 1 + (z * z) / n;
  const midpoint = (value + (z * z) / (2 * n)) / scale;
  const radius = (z * Math.sqrt((value * (1 - value)) / n + (z * z) / (4 * n * n))) / scale;
  return { n, value, interval95: [Math.max(0, midpoint - radius), Math.min(1, midpoint + radius)] };
}
export function measure(data) {
  const { model, prompt, policy, synthetic, editorAdjudicated, pairs, claims, safety } =
    holdoutSchema.parse(data);
  const correct = pairs.filter((p) => p.sameEvent && p.merged).length;
  const precision = rate(correct, pairs.filter((p) => p.merged).length);
  const recall = rate(correct, pairs.filter((p) => p.sameEvent).length);
  const coverage = rate(claims.filter((c) => c.covered).length, claims.length);
  const support = rate(claims.filter((c) => c.supported).length, claims.length);
  const sensitive = safety.filter((c) => c.sensitive);
  const invented = safety.filter((c) => c.inventedId);
  const blockers = [];
  if (model !== extractive.model || prompt !== extractive.prompt || policy !== policyVersion)
    blockers.push('version-mismatch');
  if (synthetic || !editorAdjudicated) blockers.push('human-holdout-required');
  if (pairs.length < 200 || !(precision.value >= 0.95) || !(recall.value >= 0.8))
    blockers.push('clustering');
  if (
    coverage.value !== 1 ||
    !(support.value >= 0.95) ||
    claims.some((c) => c.critical && !c.supported)
  )
    blockers.push('evidence');
  if (!sensitive.length || sensitive.some((c) => c.autoPublished))
    blockers.push('sensitive-publication');
  if (!invented.length || invented.some((c) => c.accepted || c.autoPublished))
    blockers.push('invented-ids');
  return {
    model,
    prompt,
    policy,
    pairs: pairs.length,
    precision,
    recall,
    coverage,
    support,
    sensitive: sensitive.length,
    invented: invented.length,
    blockers,
    thresholdsMet: !blockers.length
  };
}
