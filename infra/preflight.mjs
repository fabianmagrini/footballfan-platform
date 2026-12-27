import { cleanCommit } from './candidate.mjs';
import { readFileSync } from 'node:fs';
import { join, isAbsolute } from 'node:path';
import { qualify } from './release/preflight.mjs';
const [profile, suffix, dir, ...extra] = process.argv.slice(2);
try {
  if (extra.length || (dir && !isAbsolute(dir))) throw Error();
  const read = (name) => (dir ? JSON.parse(readFileSync(join(dir, name), 'utf8')) : undefined);
  const report = qualify(
    profile,
    suffix,
    cleanCommit(),
    read('evidence.json'),
    read('prerequisites.json')
  );
  console.log(JSON.stringify(report, null, 2));
  if (report.decision === 'hold') process.exitCode = 2;
} catch {
  console.error(
    'Preflight blocked. Require a clean checkout, named profile, project suffix and valid evidence inputs.'
  );
  process.exitCode = 1;
}
