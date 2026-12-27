import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, it, expect } from 'vitest';
import { evidenceStatusSchema } from '@footballfan/contracts';
import { EvidenceBadge } from './EvidenceBadge';
import { Button } from './ui/button';
afterEach(cleanup);
it.each(evidenceStatusSchema.options)('labels %s without relying on colour', (status) => {
  render(<EvidenceBadge status={status} />);
  const expected =
    status === 'corroborated' ? 'independently corroborated' : status.replaceAll('_', ' ');
  expect(screen.getByText(expected, { exact: false })).toBeVisible();
});
it('preserves link semantics and safe button defaults', () => {
  render(
    <>
      <Button disabled>Save</Button>
      <Button asChild>
        <a href="/">Home</a>
      </Button>
    </>
  );
  expect(screen.getByRole('button')).toBeDisabled();
  expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  expect(screen.getByRole('link')).toHaveAttribute('href', '/');
});

it('keeps component variants and additive layout classes', () => {
  render(
    <Button variant="outline" className="reader-action">
      Follow
    </Button>
  );
  expect(screen.getByRole('button')).toHaveClass('border-primary', 'reader-action');
});
