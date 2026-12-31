import { isDeepStrictEqual } from 'node:util';
import { target, verify, verifyCopy, verifyPlan } from './backend.mjs';
import { digest, execution, foundation, personal, requireMatch } from './execution.mjs';
import {
  migrationReview,
  handoff,
  reviewedPlan,
  stateInventory,
  recoveryReview
} from '../../packages/contracts/dist/bootstrap.js';

function inventory(args, copy, bytes) {
  verifyCopy(args, copy, bytes);
  const state = JSON.parse(bytes);
  const addresses = [];
  for (const resource of stateInventory.parse(state).resources) {
    if (resource.mode === 'data') continue;
    requireMatch(!resource.module && resource.instances.length > 0);
    for (const instance of resource.instances) {
      const key = instance.index_key;
      addresses.push(
        resource.type +
          '.' +
          resource.name +
          (key === undefined ? '' : '[' + JSON.stringify(key) + ']')
      );
    }
  }
  requireMatch(new Set(addresses).size === addresses.length);
  if (args[2] === 'bootstrap') {
    requireMatch(isDeepStrictEqual(addresses.sort(), foundation()));
    for (const root of ['bootstrap', 'hosting']) {
      requireMatch(
        isDeepStrictEqual(state.outputs?.backends?.value?.[root], target([args[0], args[1], root]))
      );
    }
  }
  return { state, addresses: addresses.sort() };
}

function object(args, receipt, bytes) {
  const { bucket, prefix } = target(args);
  const { root, state } = personal(args);
  const key =
    'projects/' +
    state +
    '/locations/australia-southeast1/keyRings/terraform-state/cryptoKeys/tf-' +
    root +
    '/cryptoKeyVersions/';
  requireMatch(
    receipt.bucket === bucket &&
      receipt.object === prefix + '/default.tfstate' &&
      receipt.keyVersion.startsWith(key) &&
      /^[1-9]\d*$/.test(receipt.keyVersion.slice(key.length))
  );
  return inventory(args, receipt.copy, bytes);
}

export function migration(args, input, files, env, now) {
  const review = migrationReview.parse(input);
  execution(args, review.execution, 'migration', env, now);
  return inventory(args, review.source, files['source.tfstate']);
}

export function confirm(args, before, input, files, previousGeneration) {
  const { matchedGeneration, ...receipt } = input;
  requireMatch(matchedGeneration === previousGeneration);
  const r = handoff.parse(receipt);
  const remote = object(args, r.remote, files['remote.tfstate']);
  const { serial, ...payload } = remote.state;
  const { serial: original, ...source } = before.state;
  requireMatch(isDeepStrictEqual(payload, source));
  if (previousGeneration === undefined)
    requireMatch(serial === original || serial === original + 1);
  else requireMatch(serial === original && r.remote.generation !== previousGeneration);
  requireMatch(
    digest(files['metadata.json']) === r.metadata && digest(files['check.tfplan.json']) === r.plan
  );
  verify(args, JSON.parse(files['metadata.json']));
  const plan = reviewedPlan.parse(JSON.parse(files['check.tfplan.json']));
  verifyPlan(args, plan);
  const clean = (change) => isDeepStrictEqual(change.actions, ['no-op']);
  requireMatch(!plan.applyable && Object.values(plan.output_changes ?? {}).every(clean));
  const addresses = [];
  for (const item of plan.resource_changes) {
    requireMatch(clean(item.change));
    if (item.mode === 'managed') addresses.push(item.address);
  }
  requireMatch(isDeepStrictEqual(addresses.sort(), remote.addresses));
}

// Only assess evidence. The storage API must enforce the generation precondition atomically.
export function recovery(args, input, files, env, now) {
  const review = recoveryReview.parse(input);
  execution(args, review.execution, 'recovery', env, now);
  const { source, current, ifGenerationMatch, displacedCopy } = review;
  requireMatch(
    current.generation === ifGenerationMatch && source.generation !== current.generation
  );
  const old = object(args, source, files['source.tfstate']);
  const live = object(args, current, files['current.tfstate']);
  requireMatch(old.state.lineage === live.state.lineage && old.state.serial < live.state.serial);
  requireMatch(
    displacedCopy === current.copy[2] && digest(files['displaced.tfstate']) === displacedCopy
  );
  return old;
}
