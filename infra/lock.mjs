import { candidate, cleanCommit } from './candidate.mjs';
const [platform, web, api, worker, ...extra] = process.argv.slice(2);
if (extra.length) throw Error('Expected platform web api worker');
console.log(JSON.stringify(candidate(cleanCommit(), platform, { web, api, worker }), null, 2));
