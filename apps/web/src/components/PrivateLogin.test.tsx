import '@testing-library/jest-dom/vitest';
import { act, render, screen, fireEvent, cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AccountControls } from './PrivateLogin';
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});
it('checks the server deadline on tab return and removes the expired key', async () => {
  vi.useFakeTimers();
  const start = Date.now();
  const send = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        uri: 'otpauth://totp/FootballFan?secret=DEMOONLY',
        expiresAt: new Date(start + 90000).toISOString()
      })
    )
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(new Response(null, { status: 429 }));
  vi.stubGlobal('fetch', send);
  render(<AccountControls />);
  fireEvent.click(screen.getByText('Account security'));
  async function submit(label: string) {
    const field = screen.getByLabelText(label);
    fireEvent.change(field, { target: { value: '123456' } });
    await act(async () => {
      fireEvent.submit(field.closest('form')!);
      await Promise.resolve();
    });
  }
  await submit('Staff setup ticket');
  expect(screen.getByRole('timer')).toHaveTextContent('90 seconds');
  expect(screen.queryByText(/Less than/)).toBeNull();
  await submit('Authenticator code');
  expect(screen.getByText(/Incorrect or reused/)).toBeVisible();
  await submit('Authenticator code');
  expect(screen.getByText(/Too many attempts/)).toBeVisible();
  vi.setSystemTime(start + 45000);
  fireEvent(document, new Event('visibilitychange'));
  expect(screen.getByText(/Less than/)).toBeVisible();
  vi.setSystemTime(start + 92000);
  fireEvent(document, new Event('visibilitychange'));
  expect(screen.queryByText('DEMOONLY')).toBeNull();
  expect(screen.queryByRole('timer')).toBeNull();
  fireEvent.click(screen.getByText('Restart setup'));
  expect(screen.getByText(/fresh setup ticket/)).toBeVisible();
  expect(send).toHaveBeenCalledTimes(3);
});
