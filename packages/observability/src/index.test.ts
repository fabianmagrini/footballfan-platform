import { it, expect, vi } from 'vitest';
import { job, requestLog, webRoute } from './index.js';

it('bounds request names and logs once across abort and completion', () => {
  const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
  try {
    const req = requestLog('web', 'secret');
    req.finish(webRoute('https://example.org/stories/secret?token=secret'), 499);
    req.finish('secret', 200);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(spy.mock.calls)).not.toContain('secret');
    expect(JSON.parse(String(spy.mock.calls[0]?.[0]))).toMatchObject({
      route: '/stories/:slug',
      status: 499,
      method: 'other'
    });
    expect(webRoute('https://example.org/secret')).toBe('unmatched');
  } finally {
    spy.mockRestore();
  }
});
it('does not serialize untrusted job output or exceptions', async () => {
  const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
  try {
    await job('worker', 'feed.poll', () => Promise.resolve('secret'));
    await expect(
      job('api', 'feed.delivery', () => Promise.reject(Error('secret')))
    ).rejects.toThrow();
    expect(JSON.stringify(spy.mock.calls)).not.toContain('secret');
    expect(spy).toHaveBeenCalledTimes(2);
  } finally {
    spy.mockRestore();
  }
});
