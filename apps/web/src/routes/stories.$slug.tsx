import { CommunityPanel } from '../components/CommunityPanel';
import { storyHead } from '../seo';
import { StoryDetail } from '../components/StoryDetail';
import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { storyQuery } from '../api';
export const Route = createFileRoute('/stories/$slug')({
  loader: ({ context, params }) => context.queryClient.fetchQuery(storyQuery(params.slug)),
  head: ({ loaderData }) => (loaderData ? storyHead(loaderData) : {}),
  component: Detail
});
function Detail() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(storyQuery(slug));
  return (
    <>
      <StoryDetail story={data} />
      <CommunityPanel key={data.id} story={data} />
    </>
  );
}
