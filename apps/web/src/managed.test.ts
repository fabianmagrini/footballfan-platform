import { afterEach, it, vi, expect } from 'vitest';
import { exchange, google, setup } from './managed';
afterEach(() => vi.unstubAllGlobals());
it('rejects unrelated redirects and malformed enrollment', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(Response.json({ url: 'https://accounts.google.com.invalid' }))
      .mockResolvedValueOnce(Response.json({ uri: 'javascript:bad' }))
  );
  await expect(google('')).rejects.toThrow();
  await expect(setup('code')).rejects.toThrow();
});
it('uses same-origin receipts without a provider bearer', async () => {
  const proof = 'a'.repeat(43);
  const send = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ moderator: false, participate: true, editorial: true, enrolled: false })
    )
    .mockResolvedValueOnce(Response.json({ proof }));
  vi.stubGlobal('fetch', send);
  expect(await exchange('community')).toBe('session:' + proof);
  expect(send).toHaveBeenLastCalledWith(
    '/api/v1/auth/community',
    expect.objectContaining({ credentials: 'same-origin', body: '{}' })
  );
});
