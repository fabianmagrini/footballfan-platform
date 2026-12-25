import { inspectOperations } from './operations.mjs';
try {
  const { failures, operationsSha256 } = inspectOperations(process.argv[2]);
  console.log(JSON.stringify({ event: 'operations.check', failures, operationsSha256 }));
  if (failures.length) process.exitCode = 1;
} catch {
  console.error('Operational evidence missing, malformed or inconsistent.');
  process.exitCode = 1;
}
