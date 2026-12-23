import { readFileSync } from 'node:fs';
import { measure } from './metrics.mjs';
const result = measure(JSON.parse(readFileSync(process.argv[2], 'utf8')));
console.log(JSON.stringify(result, null, 2));
if (!result.thresholdsMet) process.exitCode = 1;
