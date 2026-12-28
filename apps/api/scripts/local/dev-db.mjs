import { spawn } from 'node:child_process';
import { prepare } from './database.mjs';
const url = await prepare();
const dev = spawn('pnpm', ['dev'], {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: url }
});
dev.on('exit', (code) => {
  process.exitCode = code ?? 0;
});
