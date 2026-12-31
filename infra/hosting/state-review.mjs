import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  openSync,
  readFileSync,
  readdirSync,
  realpathSync
} from 'node:fs';
import { isAbsolute, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stateReview } from '../../packages/contracts/dist/bootstrap.js';
import { checkSeed, requireMatch, seedFiles } from './execution.mjs';
import { confirm, migration, recovery } from './handoff.mjs';

export function privateBundle(directory, names, exclusive = true) {
  const repo = realpathSync(fileURLToPath(new URL('../../', import.meta.url)));
  requireMatch(isAbsolute(directory) && realpathSync(directory) === resolve(directory));
  requireMatch(directory !== repo && !resolve(directory).startsWith(repo + sep));
  const folder = lstatSync(directory);
  requireMatch(
    folder.isDirectory() && folder.uid === process.getuid() && (folder.mode & 0o077) === 0
  );
  const entries = readdirSync(directory);
  if (exclusive)
    requireMatch(entries.length === names.length && entries.every((name) => names.includes(name)));
  const files = {};
  for (const name of names) {
    const fd = openSync(
      join(directory, name),
      constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK
    );
    try {
      const file = fstatSync(fd);
      requireMatch(
        file.isFile() &&
          file.nlink === 1 &&
          file.uid === process.getuid() &&
          (file.mode & 0o077) === 0 &&
          file.size > 0 &&
          file.size <= 64 * 1024 * 1024
      );
      files[name] = readFileSync(fd);
    } finally {
      closeSync(fd);
    }
  }
  return files;
}

export function inspect(args, phase, directory, receipt) {
  const input = stateReview.parse(receipt);
  requireMatch(input.phase === phase);
  if (input.phase === 'seed')
    return checkSeed(
      args,
      input.review,
      privateBundle(directory, [
        ...seedFiles,
        'inputs.tfvars.json',
        'seed.tfplan',
        'seed.tfplan.json'
      ])
    );
  const restoring = phase === 'recovery' || phase === 'recovered';
  const names = ['source.tfstate'];
  if (restoring) names.push('current.tfstate', 'displaced.tfstate');
  if (input.result) names.push('remote.tfstate', 'metadata.json', 'check.tfplan.json');
  const files = privateBundle(directory, names);
  const prior = restoring
    ? recovery(args, input.review, files)
    : migration(args, input.review, files);
  if (input.result) {
    if (restoring)
      requireMatch(
        input.result.remote.generation !== input.review.source.generation &&
          input.result.remote.copy[2] === input.review.source.copy[2]
      );
    confirm(
      args,
      prior,
      input.result,
      files,
      restoring ? input.review.current.generation : undefined
    );
  }
}
