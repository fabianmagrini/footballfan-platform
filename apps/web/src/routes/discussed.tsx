import { feedHead } from '../seo';
import { createFileRoute } from '@tanstack/react-router';
import { Feed } from '../App';
import { feedQuery } from '../api';
export const Route = createFileRoute('/discussed')({
  loader: ({ context }) => context.queryClient.fetchQuery(feedQuery('discussed')),
  head: ({ loaderData }) => feedHead('discussed', loaderData),
  component: () => <Feed view="discussed" />
});
