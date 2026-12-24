import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { deploymentImages } from './images.mjs';
import { roles } from '../candidate.mjs';

const repository = 'fabianmagrini/footballfan-platform';
const images = {};
for (const [index, slot] of ['blue', 'green'].entries()) {
  const record = JSON.parse(readFileSync(process.argv[index + 2], 'utf8'));
  images[slot] = deploymentImages(record);
  for (const role of roles) {
    execFileSync(
      'gh',
      [
        'attestation',
        'verify',
        'oci://' + images[slot][role],
        '--repo',
        repository,
        '--signer-workflow',
        repository + '/.github/workflows/candidates.yml',
        '--source-digest',
        record.commit
      ],
      { stdio: ['ignore', 'ignore', 'inherit'] }
    );
  }
}
console.log(JSON.stringify({ images }, null, 2));
