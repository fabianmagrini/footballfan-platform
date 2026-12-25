import { operatingProfile, profileName } from '../../packages/contracts/dist/profiles.js';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export const path = new URL('../hosting/gcp/profiles.json', import.meta.url);
export function projection() {
  return Object.fromEntries(
    profileName.options.filter((n) => n !== 'local').map((n) => [n, operatingProfile(n)])
  );
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  writeFileSync(path, JSON.stringify(projection(), null, 2) + '\n');
