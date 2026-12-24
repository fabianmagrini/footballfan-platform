import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { candidate, roles } from '../candidate.mjs';

const repository = 'fabianmagrini/footballfan-platform';

export function inventory(bytes, ref, config, platform) {
  const doc = JSON.parse(bytes);
  assert.equal(doc.bomFormat, 'CycloneDX');
  const image = doc.metadata.component;
  assert.equal(image.type, 'container');
  assert.equal(image.name, ref);
  assert.equal(new URL(image.purl).searchParams.get('arch'), platform.split('/')[1]);
  assert.ok(
    image.properties.some(
      ({ name, value }) => name === 'aquasecurity:trivy:ImageID' && value === config
    )
  );
  assert.ok(
    Array.isArray(doc.components) &&
      doc.components.some((c) => c.type === 'library' || c.type === 'operating-system')
  );
  const npm = doc.components.filter((c) => c.purl?.startsWith('pkg:npm/')).length;
  if (ref.startsWith('ghcr.io/' + repository + '/'))
    assert.ok(npm > 0, 'Missing application package coverage');
  return {
    npm,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    components: doc.components.length
  };
}

export function attest(subject, commit) {
  execFileSync(
    'gh',
    [
      'attestation',
      'verify',
      subject,
      '--repo',
      repository,
      '--signer-workflow',
      repository + '/.github/workflows/candidates.yml',
      '--source-digest',
      commit,
      '--source-ref',
      'refs/heads/main',
      '--deny-self-hosted-runners'
    ],
    { stdio: ['ignore', 'ignore', 'inherit'] }
  );
}

export function verifyEvidence(directory, record, verify = attest) {
  const dir = resolve(directory);
  const path = join(dir, 'scanned.json');
  const signed = JSON.parse(readFileSync(path, 'utf8'));
  const { commit, platform, images, digest } = signed;
  assert.equal(candidate(commit, platform, images).digest, digest);
  const { checks, ...expected } = record;
  assert.deepEqual(signed, expected);
  verify(path, commit);
  for (const role of roles) {
    const ref = images[role];
    assert.ok(ref.startsWith('ghcr.io/' + repository + '/' + role + '@'));
    const scan = signed.scans[role];
    assert.equal(scan.ref, ref);
    assert.equal(scan.findings, 0);
    const bytes = readFileSync(join(dir, role + '.cdx.json'));
    assert.deepEqual(inventory(bytes, ref, scan.config, platform), signed.inventories[role]);
    verify('oci://' + ref, commit);
  }
}
