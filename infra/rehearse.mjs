import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanCommit, roles } from './candidate.mjs';
import { registryScan, scanAll } from './scan.mjs';
import { stagingPair } from './staging.mjs';

const { BASELINE, ARCH, REGISTRY, GITHUB_REPOSITORY, RUNNER_TEMP } = process.env;
if (!/^[1-9]\d+$/.test(BASELINE)) throw Error('Expected a previous candidate run ID');
const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' });
const run = JSON.parse(gh('api', `repos/${GITHUB_REPOSITORY}/actions/runs/${BASELINE}`));
const dir = join(RUNNER_TEMP, 'previous');
gh('run', 'download', BASELINE, '-n', `candidate-${ARCH}-${run.run_attempt}`, '-D', dir);
const read = (folder) => JSON.parse(readFileSync(join(folder, 'lock.json'), 'utf8'));
const current = read(RUNNER_TEMP),
  previous = read(dir);
const refs = stagingPair(current, previous, run, cleanCommit(), 'linux/' + ARCH, REGISTRY);
for (const role of roles) {
  gh(
    'attestation',
    'verify',
    'oci://' + previous.images[role],
    '--repo',
    GITHUB_REPOSITORY,
    '--signer-workflow',
    GITHUB_REPOSITORY + '/' + run.path,
    '--source-digest',
    previous.commit
  );
}
const baseline = scanAll(previous, (ref, platform) => registryScan(ref, platform, true));
execFileSync('bash', ['infra/test-images.sh', ...refs], { stdio: 'inherit' });
writeFileSync(
  join(RUNNER_TEMP, 'rehearsal.json'),
  JSON.stringify(
    {
      baselineRun: BASELINE,
      baseline,
      current,
      passed: ['baseline', 'promotion', 'rollback'],
      at: new Date().toISOString()
    },
    null,
    2
  )
);
