import { feedHead } from '../seo';
import { createFileRoute } from '@tanstack/react-router';
import { Feed } from '../App';
import { feedQuery } from '../api';
export const Route = createFileRoute('/')({
  loader: ({ context }) => context.queryClient.fetchQuery(feedQuery('top')),
  head: ({ loaderData }) => feedHead('top', loaderData),
  component: () => <Feed view="top" />
});
