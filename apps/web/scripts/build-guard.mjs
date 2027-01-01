import { statSync } from 'node:fs';
export function buildGuard(root) {
  const files = ['server/server.js', 'server', 'client/assets'];
  function stamp() {
    return files
      .map((f) => {
        const s = statSync(new URL(f, root), { bigint: true });
        return [s.ino, s.mtimeNs, s.ctimeNs].join(':');
      })
      .join('/');
  }
  const start = stamp();
  let stale = false;
  return (_req, next) => {
    try {
      stale ||= stamp() !== start;
    } catch {
      stale = true;
    }
    return stale
      ? new Response('Demo build changed. Stop the server and restart with pnpm dev:demo.', {
          status: 503,
          headers: { 'cache-control': 'no-store' }
        })
      : next();
  };
}
