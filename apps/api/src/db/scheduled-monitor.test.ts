import { it, expect } from 'vitest';
import { eligible } from './scheduled-monitor.js';
const d = { job: 'monitor', minute: 60000 };
it('rejects forged jobs, future, misaligned and stale minutes before coordination', () => {
  for (const offset of [0, 29999]) expect(eligible(d.job, d, d.minute + offset)).toBe(true);
  for (const offset of [-1, 30000, 60000, NaN])
    expect(eligible(d.job, d, d.minute + offset)).toBe(false);
  expect(eligible('other', d, d.minute)).toBe(false);
  expect(eligible(d.job, { ...d, minute: 59999 }, d.minute)).toBe(false);
});

import { runMonitor } from './scheduled-monitor.js';
import { vi } from 'vitest';
function fixture() {
  return {
    authenticate: vi.fn(() => Promise.resolve(d)),
    ledger: {
      claim: vi.fn(() => Promise.resolve('sample' as const)),
      finish: vi.fn(() => Promise.resolve(true))
    },
    sample: vi.fn(() =>
      Promise.resolve({
        sampled_at: new Date(d.minute),
        event: 'operations.snapshot',
        alerts: []
      })
    ),
    publish: vi.fn(() => Promise.resolve(true))
  };
}
it('samples once only after authentication and confirmed ownership', async () => {
  const p = fixture();
  expect(await runMonitor(d.job, p, () => d.minute)).toBe('complete');
  expect(p.ledger.finish).toHaveBeenCalledWith(d, p.ledger.claim.mock.calls[0]?.at(1), true);
  expect(p.publish).toHaveBeenCalledTimes(1);
  for (const decision of ['skip', 'reject', 'unconfirmed', 'acknowledge'] as const) {
    const q = fixture();
    expect(
      await runMonitor(
        d.job,
        { ...q, ledger: { ...q.ledger, claim: () => Promise.resolve(decision) } },
        () => d.minute
      )
    ).toBe(decision);
    expect(q.sample).not.toHaveBeenCalled();
  }
  const q = fixture();
  expect(
    await runMonitor(d.job, { ...q, authenticate: () => Promise.resolve(null) }, () => d.minute)
  ).toBe('reject');
  expect(q.ledger.claim).not.toHaveBeenCalled();
});
it('keeps ambiguous commits unresolved and never retries an export', async () => {
  for (const fail of ['claim', 'publish', 'finish', 'sample']) {
    const p = fixture();
    const op = { ...p, ...p.ledger }[fail as 'claim' | 'finish' | 'publish' | 'sample'];
    op.mockRejectedValueOnce(Error('sensitive'));
    expect(await runMonitor(d.job, p, () => d.minute)).toBe(
      fail === 'sample' ? 'failed' : 'unconfirmed'
    );
    expect(p.publish).toHaveBeenCalledTimes(['publish', 'finish'].includes(fail) ? 1 : 0);
    if (fail !== 'finish' && fail !== 'sample') expect(p.ledger.finish).not.toHaveBeenCalled();
  }
  const p = fixture();
  p.publish.mockResolvedValueOnce(false);
  expect(await runMonitor(d.job, p, () => d.minute)).toBe('failed');
});
it('ignores late claim confirmation', async () => {
  const p = fixture();
  let release!: () => void;
  const wait = new Promise<'sample'>((resolve) => {
    release = () => resolve('sample');
  });
  p.ledger.claim.mockReturnValueOnce(wait);
  expect(await runMonitor(d.job, p, () => d.minute)).toBe('unconfirmed');
  release();
  await wait;
  expect(p.sample).not.toHaveBeenCalled();
});
it('never publishes stale, malformed or future evidence', async () => {
  for (const t of [d.minute - 1, NaN, d.minute + 1]) {
    const p = fixture();
    p.sample.mockResolvedValueOnce({
      sampled_at: new Date(t),
      event: 'operations.snapshot',
      alerts: []
    });
    expect(await runMonitor(d.job, p, () => d.minute)).toBe('failed');
    expect(p.publish).not.toHaveBeenCalled();
  }
});
