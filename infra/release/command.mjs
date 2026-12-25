import { prepare, authorize } from './control.mjs';
const [mode, dir, run, ledger, ...extra] = process.argv.slice(2);
try {
  if (mode === 'plan' && dir && !run) console.log(JSON.stringify(await prepare(dir), null, 2));
  else if (mode === 'authorize' && dir && run && ledger && !extra.length)
    console.log(JSON.stringify(await authorize(dir, run, ledger)));
  else throw Error();
} catch {
  console.error(
    'Release blocked. Verify the clean protected main checkout, CI, evidence, rehearsal, approval and unused change ID. See docs/runbooks/PROMOTION.md.'
  );
  process.exitCode = 1;
}
