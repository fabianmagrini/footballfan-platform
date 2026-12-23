import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

export const roles = ['web', 'api', 'worker'];
export function cleanCommit() {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  if (git('status', '--porcelain', '--untracked-files=all')) throw Error('Dirty working tree');
  return git('rev-parse', '--verify', 'HEAD');
}

export function candidate(commit, platform, images) {
  if (
    typeof commit !== 'string' ||
    !/^[a-f0-9]{40}$/.test(commit) ||
    !['linux/amd64', 'linux/arm64'].includes(platform)
  )
    throw Error('Invalid revision or platform');
  if (!images || Object.keys(images).sort().join(',') !== 'api,web,worker')
    throw Error('Expected web, api and worker images');
  const ordered = {};
  for (const role of roles) {
    const ref = images[role];
    if (
      typeof ref !== 'string' ||
      ref.length > 350 ||
      !/^(?:[a-z0-9]+(?:-[a-z0-9]+)*\.)+[a-z][a-z0-9]*(?:\/[a-z0-9]+(?:[._-][a-z0-9]+)*)+@sha256:[0-9a-f]{64}$/.test(
        ref
      )
    )
      throw Error('Expected registry/repository@sha256 digest for ' + role);
    ordered[role] = ref;
  }
  const manifest = { commit, platform, images: ordered };
  return {
    ...manifest,
    digest: 'sha256:' + createHash('sha256').update(JSON.stringify(manifest)).digest('hex')
  };
}
