import { markRead } from '../lib/visits';
import { useEffect } from 'react';
import { Shortcuts } from '../components/Shortcuts';
import { CommunityPanel } from '../components/CommunityPanel';
import { storyHead } from '../seo';
import { StoryDetail } from '../components/StoryDetail';
import { createFileRoute, redirect } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { storyQuery } from '../api';
export const Route = createFileRoute('/stories/$slug')({
  loader: async ({ context, params }) => {
    const story = await context.queryClient.fetchQuery(storyQuery(params.slug));
    if (story.slug !== params.slug && story.id !== params.slug)
      redirect({
        throw: true,
        to: '/stories/$slug',
        params: { slug: story.slug },
        replace: true,
        headers: { 'Cache-Control': 'no-store' },
        statusCode: 307
      });
    return story;
  },
  head: ({ loaderData }) => (loaderData ? storyHead(loaderData) : {}),
  component: Detail
});
function Detail() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(storyQuery(slug));
  useEffect(() => {
    markRead(data);
  }, [data]);
  return (
    <>
      <StoryDetail story={data} />
      <Shortcuts contextual stories={[data]} />
      <CommunityPanel key={data.id} story={data} />
    </>
  );
}
