import { expect, it, vi } from 'vitest';
import { rankLoop } from './rank-loop.js';
it('retries serially and stops before another batch', async () => {
  const controller = new AbortController();
  const deliver = vi.fn().mockRejectedValueOnce(Error('private')).mockResolvedValue(1);
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const wait = vi.fn(() => {
    if (deliver.mock.calls.length === 2) controller.abort();
    return Promise.resolve();
  });
  try {
    await rankLoop(controller.signal, deliver, wait);
    expect(deliver).toHaveBeenCalledTimes(2);
    expect(wait).toHaveBeenCalledWith(5000);
    expect(log).toHaveBeenCalledWith('{"event":"discussion.delivery.failed"}');
  } finally {
    log.mockRestore();
  }
});
