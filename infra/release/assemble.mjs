import { cleanCommit } from '../candidate.mjs';
import { assemble, save, validateRelease } from './evidence.mjs';
try {
  const dir = process.argv[2];
  const record = assemble(dir);
  const missing = await validateRelease(record, dir, cleanCommit());
  if (missing.length) {
    console.error(JSON.stringify({ missing }));
    process.exitCode = 1;
  } else
    console.log(
      JSON.stringify({
        event: 'release.assembled',
        commit: record.commit,
        digest: record.digest,
        evidenceSha256: save(dir, record)
      })
    );
} catch {
  console.error('Assembly blocked. Check the clean checkout, private files and output path.');
  process.exitCode = 1;
}
