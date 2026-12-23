// The scheduled worker exits on completion, before any recurring health check.
import { existsSync } from 'node:fs';
const path = existsSync('dist/server/server.js')
  ? '3000/robots.txt'
  : (process.env.API_PORT ?? '3001') + '/api/v1/health';
const response = await fetch('http://127.0.0.1:' + path);
if (!response.ok) process.exitCode = 1;
