import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

import { execFileSync } from 'node:child_process';
import { mirroredSlots, manifestDigest } from './mirror.mjs';
import { attest, verifyEvidence } from '../security/inventory.mjs';
import { readFileSync } from 'node:fs';
import { deploymentImages } from './images.mjs';
const [, , blue, green, option, project, profile, ...extra] = process.argv;
assert(
  blue &&
    green &&
    !extra.length &&
    ((!option && !project && !profile) || (option === '--gcp' && project))
);
const records = {};
let images = {};
for (const [index, slot] of ['blue', 'green'].entries()) {
  const record = JSON.parse(readFileSync(process.argv[index + 2], 'utf8'));
  records[slot] = record;
  images[slot] = deploymentImages(record);
  verifyEvidence(dirname(process.argv[index + 2]), record);
}
if (option === '--gcp') {
  const path = join(dirname(green), 'rehearsal.json');
  const bytes = readFileSync(path);
  attest(path, records.green.commit);
  assert(readFileSync(path).equals(bytes));
  const rehearsal = JSON.parse(bytes);
  const age = Date.now() - Date.parse(rehearsal.at);
  assert(age >= 0 && age <= 86400000);
  images = mirroredSlots(
    project,
    records,
    rehearsal,
    (ref) =>
      manifestDigest(
        execFileSync('crane', ['manifest', ref], { timeout: 30000, maxBuffer: 4194304 }),
        ref
      ),
    profile
  );
}
console.log(JSON.stringify({ images, profile }, null, 2));
