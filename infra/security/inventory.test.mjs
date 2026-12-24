import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { candidate, roles } from '../candidate.mjs';
import { inventory, verifyEvidence } from './inventory.mjs';

const config = 'sha256:' + 'a'.repeat(64);
const platform = 'linux/amd64';
const images = Object.fromEntries(
  roles.map((r) => [r, 'ghcr.io/fabianmagrini/footballfan-platform/' + r + '@' + config])
);
const lock = candidate('f'.repeat(40), platform, images);

function example(name) {
  return JSON.stringify({
    bomFormat: 'CycloneDX',
    metadata: {
      component: {
        type: 'container',
        name,
        purl: 'pkg:oci/test?arch=amd64',
        properties: [{ name: 'aquasecurity:trivy:ImageID', value: config }]
      }
    },
    components: [{ type: 'library', name: 'example', purl: 'pkg:npm/example@1' }]
  });
}
test('SBOM must identify the registry image, architecture, config and packages', () => {
  const bytes = example(images.api);
  assert.equal(inventory(bytes, images.api, config, platform).components, 1);
  for (const args of [
    [bytes, images.worker, config, platform],
    [bytes, images.api, 'changed', platform],
    [bytes, images.api, config, 'linux/arm64'],
    [bytes.replace('library', 'unknown'), images.api, config, platform],
    [bytes.replace('pkg:npm', 'pkg:apk'), images.api, config, platform]
  ])
    assert.throws(() => inventory(...args));
});
test('gate verifies all four subjects and rejects missing, substituted or altered evidence', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'ff-inventory-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const record = { ...lock, scans: {}, inventories: {} };
  for (const role of roles) {
    const ref = images[role],
      bytes = example(ref);
    record.scans[role] = { ref, config, findings: 0 };
    record.inventories[role] = inventory(bytes, ref, config, platform);
    writeFileSync(join(dir, role + '.cdx.json'), bytes);
  }
  const path = join(dir, 'scanned.json');
  writeFileSync(path, JSON.stringify(record));
  const subjects = [];
  verifyEvidence(dir, { ...record, checks: {} }, (subject, commit) => {
    assert.equal(commit, lock.commit);
    subjects.push(subject);
  });
  assert.deepEqual(subjects, [path, ...roles.map((role) => 'oci://' + images[role])]);
  assert.throws(
    () =>
      verifyEvidence(dir, record, () => {
        throw Error('invalid signature');
      }),
    /invalid signature/
  );
  assert.throws(() => verifyEvidence(dir, { ...record, platform: 'linux/arm64' }, () => {}));
  for (const bad of [example(images.worker), example(images.web) + ' ']) {
    writeFileSync(join(dir, 'web.cdx.json'), bad);
    assert.throws(() => verifyEvidence(dir, record, () => {}));
  }
  rmSync(join(dir, 'web.cdx.json'));
  assert.throws(() => verifyEvidence(dir, record, () => {}), /ENOENT/);
});
