import { feedHead } from '../seo';
import { createFileRoute } from '@tanstack/react-router';
import { Feed } from '../App';
import { feedQuery } from '../api';
export const Route = createFileRoute('/latest')({
  loader: ({ context }) => context.queryClient.fetchQuery(feedQuery('latest')),
  head: ({ loaderData }) => feedHead('latest', loaderData),
  component: () => <Feed view="latest" />
});
