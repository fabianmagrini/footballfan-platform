import { operatingProfile } from '../../packages/contracts/dist/profiles.js';
import { pathToFileURL } from 'node:url';
export function estimate(
  profile,
  { hours = 0, hourly = 0, extras = 0, customDomain = false } = {}
) {
  const users = operatingProfile(profile).members;
  if (![hours, hourly, extras].every((v) => Number.isFinite(v) && v >= 0))
    throw RangeError('Invalid cost');
  if (!users) return { fixtures: 0 };
  if (users > 50000) throw RangeError('Reprice usage');
  const overhead = hours * hourly + extras;
  return {
    better: overhead,
    workos: overhead + (customDomain ? 99 : 0),
    clerk: 20 + overhead,
    auth0: 35 + overhead,
    google: overhead
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  for (const name of ['local', 'personal', 'beta', 'production']) console.log(name, estimate(name));
