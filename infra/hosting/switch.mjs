import { resolve4 } from 'node:dns/promises';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { switchTraffic, checkPlan, verifyDestination } from './traffic.mjs';
import { probe } from './probe.mjs';

const [from, to, flag] = process.argv.slice(2);
if (flag !== '--apply-staging') throw Error('Require FROM TO --apply-staging');
const dir = mkdtempSync(join(tmpdir(), 'ff-plan-'));
function terraform(...args) {
  return execFileSync('terraform', args, {
    cwd: new URL('./aws/', import.meta.url),
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024
  });
}
try {
  await switchTraffic(from, to, {
    probe,
    settle: async (slot) => {
      await setTimeout(90000);
      await verifyDestination(slot, resolve4);
    },
    apply: (oldSlot, newSlot) => {
      const file = join(dir, newSlot + '.tfplan');
      terraform('plan', '-input=false', '-var=active_slot=' + newSlot, '-out=' + file);
      checkPlan(JSON.parse(terraform('show', '-json', file)), oldSlot, newSlot);
      terraform('apply', '-input=false', file);
    }
  });
  console.log('Verified staging traffic', to);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
