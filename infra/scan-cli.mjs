import { readFileSync } from 'node:fs';
import { cleanCommit } from './candidate.mjs';
import { registryScan, scanAll } from './scan.mjs';
const lock = JSON.parse(readFileSync(process.argv[2], 'utf8'));
if (lock.commit !== cleanCommit()) throw Error('Candidate checkout mismatch');
const result = scanAll(lock, (ref, platform) =>
  registryScan(ref, platform, process.env.FF_NATIVE_TRIVY === '1')
);
console.log(JSON.stringify(result, null, 2));
