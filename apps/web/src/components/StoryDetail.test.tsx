import '@testing-library/jest-dom/vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { it, expect, afterEach } from 'vitest';
import type { Story } from '@footballfan/contracts';
import { StoryDetail } from './StoryDetail';
afterEach(cleanup);
const sentence = { text: 'Talks remain unconfirmed.', claimIds: ['c'], sourceIds: ['r2'] };
const story: Story = {
  id: 'test',
  slug: 'test',
  headline: 'Club responds',
  state: 'DEVELOPING',
  version: 2,
  category: 'transfer',
  evidenceStatus: 'disputed',
  lastMaterialUpdateAt: '2026-01-01T00:00:00Z',
  sources: [
    { id: 'r1', publisher: 'Weekly', role: 'origin', url: 'https://example.org/a' },
    { id: 'r2', publisher: 'Club', role: 'denial', url: 'https://example.org/b' }
  ],
  entities: [],
  summary: [],
  engagement: { upvotes: 0, commentCount: 0 },
  aiAssisted: false
};
it('explains missing history and brief without inventing a date', () => {
  render(<StoryDetail story={story} />);
  expect(screen.getByText(/brief is unavailable/)).toBeVisible();
  expect(screen.getByText(/No public developments/)).toBeVisible();
  expect(screen.queryByText(/First seen/)).toBeNull();
});
it('links uncertainty to the correct alternative source and preserves its role', () => {
  render(<StoryDetail story={{ ...story, uncertainty: [sentence] }} />);
  expect(screen.getByRole('link', { name: 'Source 2: Club' })).toHaveAttribute('href', '#source-2');
  expect(screen.getByText('Denial').closest('li')).toHaveAttribute('id', 'source-2');
  expect(screen.getByRole('link', { name: /Club ↗/ })).toHaveAttribute(
    'href',
    'https://example.org/b'
  );
});
