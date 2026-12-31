import { inspect } from './state-review.mjs';
import { readFileSync } from 'node:fs';
import { render, verify, verifyPlan, verifyCopy } from './backend.mjs';
const [command, ...args] = process.argv.slice(2);
try {
  if (command === 'render') process.stdout.write(render(args));
  else if (command === 'inspect' && args.length === 5) {
    inspect(args.slice(0, 3), args[3], args[4], JSON.parse(readFileSync(0, 'utf8')));
    console.log('Offline evidence matches. No authorization or state change.');
  } else if (command === 'verify') {
    verify(args, JSON.parse(readFileSync(0, 'utf8')));
    console.log('Backend metadata matches.');
  } else if (command === 'plan') {
    verifyPlan(args, JSON.parse(readFileSync(0, 'utf8')));
    console.log('Plan target matches.');
  } else if (command === 'copy') {
    verifyCopy(args.slice(0, 3), args.slice(3), readFileSync(0));
    console.log('Snapshot matches independent evidence.');
  } else throw Error();
} catch {
  console.error('State check failed. Check command, profile, suffix, root and protected input.');
  process.exitCode = 1;
}
