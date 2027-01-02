import { dashboard } from './personal-dashboard.mjs';
import { readFileSync } from 'node:fs';
import { report } from './personal-report.mjs';
try {
  const html = process.argv[2] === '--html';
  if (process.argv.length !== (html ? 3 : 2)) throw Error();
  const input = readFileSync(0, 'utf8');
  const snapshot = JSON.parse(input);
  console.log(html ? dashboard(snapshot) : JSON.stringify(report(snapshot), null, 2));
} catch {
  console.error('Invalid Personal rehearsal snapshot. Keep evidence private.');
  process.exitCode = 1;
}
