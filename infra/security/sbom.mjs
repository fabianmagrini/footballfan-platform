import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { roles } from '../candidate.mjs';
import { inventory, verifyEvidence } from './inventory.mjs';

const [command, dir] = process.argv.slice(2);
const path = join(dir, 'scanned.json');
const record = JSON.parse(readFileSync(path, 'utf8'));
if (command === 'generate') {
  const inventories = {};
  for (const role of roles) {
    const ref = record.images[role];
    const output = join(dir, role + '.cdx.json');
    execFileSync(
      'trivy',
      [
        'image',
        '--image-src',
        'remote',
        '--platform',
        record.platform,
        '--format',
        'cyclonedx',
        '--output',
        output,
        '--no-progress',
        ref
      ],
      { stdio: 'inherit' }
    );
    inventories[role] = inventory(
      readFileSync(output),
      ref,
      record.scans[role].config,
      record.platform
    );
  }
  writeFileSync(path, JSON.stringify({ ...record, inventories }, null, 2) + '\n');
} else if (command === 'verify') verifyEvidence(dir, record);
else throw Error('Expected generate or verify');
