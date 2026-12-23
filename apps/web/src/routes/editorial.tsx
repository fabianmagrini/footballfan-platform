import { createFileRoute } from '@tanstack/react-router';
import { Editorial } from '../components/Editorial';
export const Route = createFileRoute('/editorial')({
  head: () => ({
    meta: [
      { title: 'Editorial review | Football Fan' },
      { name: 'robots', content: 'noindex, nofollow' }
    ]
  }),
  component: Editorial
});
