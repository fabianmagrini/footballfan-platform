import '@testing-library/jest-dom/vitest';
import { render, screen, within } from '@testing-library/react';
import { RouterContextProvider } from '@tanstack/react-router';
import { it, expect } from 'vitest';
import { getRouter } from '../router';
import { ReaderShell } from './ReaderShell';
it('provides a focusable skip target and direct links to every working feed', () => {
  render(
    <RouterContextProvider router={getRouter()}>
      <ReaderShell>News</ReaderShell>
    </RouterContextProvider>
  );
  const main = screen.getByRole('main');
  expect(screen.getByText('Skip to content')).toHaveAttribute('href', '#' + main.id);
  expect(main).toHaveAttribute('tabindex', '-1');
  expect(
    within(screen.getByRole('navigation'))
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
  ).toEqual(['/', '/latest', '/discussed', '/following', '/search']);
  expect(screen.getByRole('contentinfo')).toHaveTextContent('footballfan.com.au');
});
