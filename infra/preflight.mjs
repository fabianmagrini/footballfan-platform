import { privateBundle } from './hosting/state-review.mjs';
import { cleanCommit } from './candidate.mjs';
import { qualify } from './release/preflight.mjs';

function report(args) {
  if (args.length === 1 && args[0] === '--rehearse') {
    // Never consume a candidate or private inputs in the working-tree rehearsal.
    const reports = ['personal', 'beta', 'production'].map((profile) =>
      qualify(profile, 'abcd1234', null)
    );
    if (reports.some((r) => r.decision !== 'hold' || r.activation || r.provision)) throw Error();
    return {
      mode: 'offline-rehearsal',
      decision: 'hold',
      provision: false,
      activation: false,
      reports
    };
  }
  const [profile, suffix, dir, bundle, ...extra] = args;
  if (
    extra.length ||
    args.some((arg) => !arg) ||
    profile === '--rehearse' ||
    (bundle && profile !== 'personal')
  )
    throw Error();
  const commit = cleanCommit();
  const files = dir
    ? privateBundle(dir, ['evidence.json', 'prerequisites.json'], false)
    : undefined;
  return qualify(
    profile,
    suffix,
    commit,
    files && JSON.parse(files['evidence.json']),
    files && JSON.parse(files['prerequisites.json']),
    Date.now(),
    bundle
      ? privateBundle(bundle, ['hosting.tfplan', 'hosting.tfplan.json', 'metadata.json'])
      : undefined
  );
}
try {
  const result = report(process.argv.slice(2));
  console.log(JSON.stringify(result, null, 2));
  if (result.decision === 'hold') process.exitCode = 2;
} catch {
  console.error(
    'Preflight blocked. Check the clean candidate, target and protected evidence, or use --rehearse alone.'
  );
  process.exitCode = 1;
}
