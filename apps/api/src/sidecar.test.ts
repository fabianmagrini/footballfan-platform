import { expect, test, vi } from 'vitest';
import { sidecarOnly } from './sidecar.js';
test('hosted API trusts loopback sockets and preserves exact readiness access', () => {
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

// Offline policy model after the real socket guard. No runtime gate is installed.
function attempt(
  method: string,
  url: string,
  remoteAddress: string,
  grant: unknown,
  dispatch: () => void
) {
  const end = vi.fn();
  const writeHead = vi.fn();
  sidecarOnly(
    { method, url, socket: { remoteAddress } } as unknown as Parameters<typeof sidecarOnly>[0],
    { writeHead, end } as unknown as Parameters<typeof sidecarOnly>[1],
    () => {
      if (grant === 'verified') return dispatch();
      writeHead(503, { 'Cache-Control': 'no-store' });
      end();
    }
  );
  return { writeHead, end };
}

test('proposed immediate refusal stops database paths before dispatch with no deferred replay', () => {
  const dispatch = vi.fn();
  for (const [method, path] of [
    ['GET', 'feed'],
    ['POST', 'comments'],
    ['GET', 'auth/reader'],
    ['POST', 'identity/start'],
    ['GET', 'identity/callback/google'],
    ['GET', 'ready']
  ] as const) {
    for (const grant of ['busy', 'expired', undefined]) {
      const result = attempt(
        method,
        '/api/v1/' + path,
        path === 'ready' ? '192.0.2.1' : '127.0.0.1',
        grant,
        dispatch
      );
      expect(result.writeHead).toHaveBeenCalledWith(503, { 'Cache-Control': 'no-store' });
      expect(result.end).toHaveBeenCalledTimes(1);
    }
  }
  expect(dispatch).not.toHaveBeenCalled();
  attempt('GET', '/api/v1/feed', '127.0.0.1', 'verified', dispatch);
  expect(dispatch).toHaveBeenCalledTimes(1);
});

test('capacity cannot bypass the private socket guard', () => {
  const dispatch = vi.fn();
  for (const grant of ['busy', 'verified']) {
    const result = attempt('GET', '/api/v1/feed', '192.0.2.1', grant, dispatch);
    expect(result.writeHead).toHaveBeenCalledWith(403, { 'Cache-Control': 'no-store' });
  }
  expect(dispatch).not.toHaveBeenCalled();
});

test.each(['personal', 'beta', 'production', undefined])(
  'direct probe access for %s',
  (profile) => {
    vi.stubEnv('FF_PROFILE', profile);
    try {
      for (const [method, url, allowed] of [
        ['GET', '/api/v1/health', profile === 'personal'],
        ['GET', '/api/v1/ready', true],
        ['GET', '/api/v1/health/', false],
        ['GET', '/api/v1/health?check=1', false],
        ['GET', '/api/v1/Health', false],
        ['HEAD', '/api/v1/health', false],
        ['POST', '/api/v1/health', false],
        ['GET', '/api/v1/auth/reader', false]
      ] as const) {
        const dispatch = vi.fn();
        const result = attempt(method, url, '192.0.2.1', 'verified', dispatch);
        expect(dispatch).toHaveBeenCalledTimes(Number(allowed));
        if (!allowed)
          expect(result.writeHead).toHaveBeenCalledWith(403, { 'Cache-Control': 'no-store' });
      }
    } finally {
      vi.unstubAllEnvs();
    }
  }
);
