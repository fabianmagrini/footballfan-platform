import { expect, test, vi } from 'vitest';
import { sidecarOnly } from './sidecar.js';
test('hosted API trusts loopback sockets and the exact readiness probe only', () => {
  for (const [remoteAddress, url, allowed] of [
    ['127.0.0.1', '/api/v1/feed', true],
    ['192.0.2.1', '/api/v1/ready', true],
    ['192.0.2.1', '/api/v1/feed', false],
    ['192.0.2.1', '/api/v1/ready/', false]
  ] as const) {
    const next = vi.fn(),
      end = vi.fn();
    sidecarOnly(
      {
        socket: { remoteAddress },
        url,
        method: 'GET',
        headers: { 'x-forwarded-for': '127.0.0.1' }
      } as unknown as Parameters<typeof sidecarOnly>[0],
      { writeHead: vi.fn(), end } as unknown as Parameters<typeof sidecarOnly>[1],
      next
    );
    expect(next).toHaveBeenCalledTimes(Number(allowed));
    expect(end).toHaveBeenCalledTimes(Number(!allowed));
  }
});
