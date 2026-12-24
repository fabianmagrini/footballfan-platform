import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { candidate, roles } from './candidate.mjs';

const scanner =
  'aquasec/trivy@sha256:8f6bb947dbc528902e11f2f5be52f7b519f6a39d5d148f41166f2040499768fb';
const sha = (value) => 'sha256:' + createHash('sha256').update(value).digest('hex');
const run = (bin, args) =>
  execFileSync(bin, args, {
    encoding: 'utf8',
    env: { ...process.env, TZ: 'UTC' },
    maxBuffer: 64 * 1024 * 1024,
    timeout: 300000
  });
export function registryScan(ref, platform, privateRunner = false) {
  const raw = run('docker', ['buildx', 'imagetools', 'inspect', '--raw', ref]);
  verifyManifest(raw, ref);
  const args = [
    'image',
    '--image-src',
    'remote',
    '--platform',
    platform,
    '--scanners',
    'vuln',
    '--severity',
    'HIGH,CRITICAL',
    '--no-progress',
    '--format',
    'json',
    ref
  ];
  if (privateRunner)
    return {
      raw,
      report: JSON.parse(run('trivy', args)),
      version: JSON.parse(run('trivy', ['version', '--format', 'json']))
    };
  const output = run('docker', [
    'run',
    '--rm',
    '--entrypoint',
    'sh',
    scanner,
    '-ec',
    'trivy "$@"; echo; echo FF_VERSION; trivy version --format json',
    'scan',
    ...args
  ]);
  const [report, version] = output.split('\nFF_VERSION\n');
  return { raw, report: JSON.parse(report), version: JSON.parse(version) };
}
function verifyManifest(raw, ref) {
  const manifest = JSON.parse(raw);
  if (
    sha(raw) !== ref.split('@')[1] ||
    manifest.schemaVersion !== 2 ||
    manifest.manifests ||
    !manifest.layers?.length ||
    !/^sha256:[a-f0-9]{64}$/.test(manifest.config?.digest)
  )
    throw Error('Expected an exact single-platform registry manifest');
  return manifest.config.digest;
}
function recent(value, now, hours) {
  const age = now - Date.parse(value);
  return typeof value === 'string' && value.endsWith('Z') && age >= 0 && age <= hours * 3600000;
}
export function assess(lock, role, { raw, report, version }, now = Date.now()) {
  const ref = lock.images[role];
  const config = verifyManifest(raw, ref);
  const meta = report.Metadata,
    image = meta?.ImageConfig;
  if (
    report.ArtifactName !== ref ||
    meta?.ImageID !== config ||
    image?.os + '/' + image?.architecture !== lock.platform
  )
    throw Error('Scan target mismatch');
  if (
    !Array.isArray(report.Results) ||
    !report.Results.some((r) => r.Class === 'os-pkgs' || r.Class === 'lang-pkgs')
  )
    throw Error('No package coverage');
  const findings = report.Results.flatMap((r) => {
    if (r.Vulnerabilities !== undefined && !Array.isArray(r.Vulnerabilities))
      throw Error('Invalid scan results');
    return r.Vulnerabilities ?? [];
  });
  if (findings.length)
    throw Error(
      'blocked by ' +
        findings.length +
        ' HIGH/CRITICAL findings: ' +
        findings
          .slice(0, 10)
          .map((v) => v.VulnerabilityID)
          .join(', ')
    );
  if (meta.OS?.EOSL || meta.OS?.Eosl) throw Error('Unsupported operating system');
  if (
    version.Version !== '0.76.2' ||
    !recent(version.VulnerabilityDB?.UpdatedAt, now, 48) ||
    !recent(report.CreatedAt, now, 1)
  )
    throw Error('Invalid scanner or stale vulnerability data');
  return {
    digest: lock.digest,
    role,
    ref,
    config,
    scanner: version.Version,
    database: version.VulnerabilityDB.UpdatedAt,
    at: report.CreatedAt,
    findings: 0
  };
}
export function scanAll(lock, read) {
  const verified = candidate(lock.commit, lock.platform, lock.images);
  if (verified.digest !== lock.digest) throw Error('Candidate digest mismatch');
  const scans = {},
    errors = [];
  for (const role of roles) {
    try {
      scans[role] = assess(verified, role, read(verified.images[role], verified.platform));
    } catch (error) {
      errors.push(role + ': ' + error.message);
    }
  }
  if (errors.length) throw Error(errors.join('\n'));
  return { ...verified, scans };
}
export function validScans(record, now, reviewedAt = Date.parse(record?.checks?.imageScan?.at)) {
  return roles.every((role) => {
    const scan = record?.scans?.[role];
    return (
      scan?.digest === record?.digest &&
      scan?.role === role &&
      scan?.ref === record?.images?.[role] &&
      scan?.scanner === '0.76.2' &&
      scan.findings === 0 &&
      /^sha256:[a-f0-9]{64}$/.test(scan.config) &&
      recent(scan.at, now, 24) &&
      recent(scan.database, now, 48) &&
      Date.parse(scan.database) <= Date.parse(scan.at) &&
      Date.parse(scan.at) <= reviewedAt
    );
  });
}
