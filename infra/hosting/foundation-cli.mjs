import { readFileSync } from 'node:fs';
import { cleanCommit } from '../candidate.mjs';
import { seedFiles } from './execution.mjs';
import { privateBundle } from './state-review.mjs';
import { readiness, requestReview, compareDecision } from './foundation.mjs';

function run(args) {
  if (args.length === 1 && args[0] === 'report') return readiness();
  const [mode, suffix, seed, review] = args;
  if (args.length !== 4 || !['request', 'compare'].includes(mode)) throw Error();
  const decision = mode === 'compare' ? JSON.parse(readFileSync(0, 'utf8')) : undefined;
  const commit = cleanCommit();
  const input = JSON.parse(privateBundle(review, ['review.json'])['review.json']);
  const files = privateBundle(seed, [
    ...seedFiles,
    'inputs.tfvars.json',
    'seed.tfplan',
    'seed.tfplan.json'
  ]);
  const report = requestReview(suffix, commit, input, files);
  return mode === 'compare' ? compareDecision(report, decision) : report;
}
try {
  console.log(JSON.stringify(run(process.argv.slice(2)), null, 2));
  process.exitCode = 2;
} catch {
  console.error(
    'Foundation review blocked. Check command, clean commit, private evidence and review window.'
  );
  process.exitCode = 1;
}
