import { execFileSync } from 'node:child_process';
import { review } from './upstream.mjs';
const read = (url) =>
  execFileSync(
    'curl',
    ['--fail', '--silent', '--show-error', '--retry', '2', '--max-time', '30', url],
    { encoding: 'utf8', maxBuffer: 4194304 }
  );
const github = (path) => JSON.parse(read('https://api.github.com/repos/pgvector/pgvector/' + path));
console.log(
  JSON.stringify(
    review(
      read('https://www.postgresql.org/support/security/17/'),
      github('tags'),
      github('security-advisories')
    )
  )
);
