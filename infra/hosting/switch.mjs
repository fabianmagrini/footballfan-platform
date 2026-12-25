import { resolve4 } from 'node:dns/promises';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { switchTraffic } from './traffic.mjs';
import * as aws from './aws/traffic.mjs';
import * as gcp from './gcp/traffic.mjs';
import { probe } from './probe.mjs';

const [from, to, flag, provider = 'aws', ...extra] = process.argv.slice(2);
if (flag !== '--apply-staging' || !['aws', 'gcp'].includes(provider) || extra.length)
  throw Error('Require FROM TO --apply-staging [aws|gcp]');
const adapter = provider === 'aws' ? aws : gcp;
const dir = mkdtempSync(join(tmpdir(), 'ff-plan-'));
function terraform(...args) {
  return execFileSync('terraform', args, {
    cwd: new URL('./' + provider + '/', import.meta.url),
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024
  });
}
try {
  if (provider === 'gcp') await gcp.verifyDestination(from);
  await switchTraffic(from, to, {
    probe,
    settle: async (slot) => {
      await setTimeout(90000);
      if (provider === 'aws') await aws.verifyDestination(slot, resolve4);
      else await gcp.verifyDestination(slot);
    },
    apply: (oldSlot, newSlot) => {
      const file = join(dir, newSlot + '.tfplan');
      terraform('plan', '-input=false', '-var=active_slot=' + newSlot, '-out=' + file);
      adapter.checkPlan(JSON.parse(terraform('show', '-json', file)), oldSlot, newSlot);
      terraform('apply', '-input=false', file);
    }
  });
  console.log('Verified staging traffic', to);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
