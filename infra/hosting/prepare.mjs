import { dirname } from 'node:path';
import { verifyEvidence } from '../security/inventory.mjs';
import { readFileSync } from 'node:fs';
import { deploymentImages } from './images.mjs';
const images = {};
for (const [index, slot] of ['blue', 'green'].entries()) {
  const record = JSON.parse(readFileSync(process.argv[index + 2], 'utf8'));
  images[slot] = deploymentImages(record);
  verifyEvidence(dirname(process.argv[index + 2]), record);
}
console.log(JSON.stringify({ images }, null, 2));
