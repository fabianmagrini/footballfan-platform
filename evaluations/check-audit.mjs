import { readAudit } from './audit.mjs';
try {
  const result = readAudit(process.argv[2]);
  console.log(JSON.stringify(result, null, 2));
  if (!result.thresholdsMet) process.exitCode = 1;
} catch {
  console.error('AI assessment blocked. Missing or invalid private audit.');
  process.exitCode = 1;
}
