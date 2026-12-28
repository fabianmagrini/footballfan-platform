import ts from 'typescript';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

// Compile with the same decorator metadata and module resolution as the release build.
let api;
let restart = Promise.resolve();
const host = ts.createWatchCompilerHost('tsconfig.build.json', { noEmitOnError: true }, ts.sys);
const build = host.afterProgramCreate;
host.afterProgramCreate = (program) => {
  build(program);
  if (
    ts
      .getPreEmitDiagnostics(program.getProgram())
      .some((d) => d.category === ts.DiagnosticCategory.Error)
  )
    return;
  restart = restart.then(async () => {
    if (api?.pid && api.exitCode === null && api.signalCode === null) {
      const stopped = once(api, 'exit');
      api.kill();
      await stopped;
    }
    api = spawn(process.execPath, ['dist/main.js'], {
      stdio: 'inherit',
      env: { ...process.env, API_HOST: '127.0.0.1' }
    });
  });
};
const watcher = ts.createWatchProgram(host);
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, () => {
    watcher.close();
    api?.kill();
    process.exitCode = 0;
  });
