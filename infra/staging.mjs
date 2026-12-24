import { candidate, roles } from './candidate.mjs';

export function stagingPair(current, previous, run, commit, platform, registry) {
  if (
    run.path !== '.github/workflows/candidates.yml' ||
    run.event !== 'workflow_dispatch' ||
    run.head_branch !== 'main' ||
    run.conclusion !== 'success' ||
    run.head_sha !== previous.commit ||
    previous.commit === commit ||
    current.commit !== commit
  )
    throw Error('Invalid staging baseline');
  for (const item of [current, previous]) {
    if (
      item.platform !== platform ||
      candidate(item.commit, item.platform, item.images).digest !== item.digest
    )
      throw Error('Incorrect staging lock');
    for (const role of roles) {
      if (!item.images[role].startsWith(registry + '/' + role + '@'))
        throw Error('Unexpected staging repository');
    }
  }
  if (roles.every((role) => current.images[role] === previous.images[role]))
    throw Error('No change to rehearse');
  return [current, previous].flatMap(({ images }) => [images.api, images.web, images.worker]);
}
