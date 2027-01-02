import { privateBundle } from './state-review.mjs';
import { localReview, prerequisites, removalVerified } from './prerequisites.mjs';
try {
  const [mode, dir, ...extra] = process.argv.slice(2);
  if (
    extra.length ||
    !['status', 'review', 'removal'].includes(mode) ||
    (mode === 'status') !== (dir === undefined)
  )
    throw Error();
  const removal = mode === 'removal';
  const files = dir
    ? privateBundle(dir, removal ? ['prerequisites.json', 'removal.json'] : ['prerequisites.json'])
    : null;
  const snapshot = files ? JSON.parse(files['prerequisites.json'].toString('utf8')) : undefined;
  const report = removal
    ? {
        decision: 'hold',
        provision: false,
        removalConsistent: removalVerified(
          snapshot,
          JSON.parse(files['removal.json'].toString('utf8'))
        )
      }
    : prerequisites(snapshot, localReview());
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = 2;
} catch {
  console.error('HOLD: invalid private prerequisite review. No provider actions.');
  process.exitCode = 1;
}
