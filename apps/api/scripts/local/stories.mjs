import { storySchema } from '@footballfan/contracts';
import { digest } from '../../dist/auth/admission.js';
const entries = [
  [
    'harbour-signing',
    'Harbour FC',
    'transfer',
    'officially_announced',
    'Harbour FC sign striker Ana Vale',
    'The club confirmed a two-year deal after a medical on Tuesday.',
    'Harbour opened talks with Vale last week.'
  ],
  [
    'coast-loan',
    'Coast United',
    'transfer',
    'speculative',
    'Could Leo Park join Coast United on loan?',
    'A local columnist has linked Park with a move to Coast United.',
    'No loan agreement has been confirmed.'
  ],
  [
    'cup-night',
    'Harbour FC',
    'competition',
    'officially_announced',
    'Southern Cup final moves to Friday night',
    'Harbour FC will meet Coast United at 7 pm on Friday.',
    'The league reviewed the schedule after a clash with the junior finals.'
  ],
  [
    'river-stand',
    'River City',
    'club',
    'reported',
    'River City weigh up a new north stand',
    'The proposed stand could add 900 seats to the ground.',
    'The council has received a planning application.'
  ],
  [
    'salary-vote',
    'Southern League',
    'governance',
    'disputed',
    'Clubs dispute timing of salary vote',
    'Two clubs say the vote is still open despite an earlier report.',
    'An initial report said voting had closed.'
  ],
  [
    'valley-coach',
    'Valley Athletic',
    'club',
    'officially_announced',
    'Valley Athletic appoint Mira Chen as head coach',
    'Chen moves up from the academy on a one-year contract.',
    'The board met on Monday to review its shortlist.'
  ]
];
export async function stories(db) {
  await db.begin(async (tx) => {
    for (const [
      index,
      [slug, name, category, status, headline, text, initial]
    ] of entries.entries()) {
      const id = 'demo-' + slug,
        source = id + '-source',
        claim = id + '-claim',
        pending = slug === 'valley-coach';
      const first = new Date(
          Date.UTC(2026, 11, 24 + (slug === 'cup-night' ? 4 : index), slug === 'cup-night' ? 0 : 1)
        ).toISOString(),
        last = new Date(
          Date.UTC(2026, 11, 24 + (slug === 'cup-night' ? 4 : index), slug === 'cup-night' ? 2 : 3)
        ).toISOString();
      const sentence = (text) => ({ text, sourceIds: [source], claimIds: [claim] });
      const body = {
        headline,
        category,
        evidenceStatus: status,
        firstSeenAt: first,
        summary: [sentence(text)],
        timeline: [
          { ...sentence(initial), at: first, status: 'reported', kind: 'report' },
          { ...sentence(text), at: last, status, kind: 'update' }
        ],
        entities: [
          {
            type: category === 'governance' ? 'competition' : 'club',
            id: name.toLowerCase().replaceAll(' ', '-'),
            name
          },
          ...(slug === 'cup-night'
            ? [
                { id: 'coast-united', name: 'Coast United', type: 'club' },
                { id: 'southern-cup', name: 'Southern Cup', type: 'competition' }
              ]
            : []),
          ...(slug === 'coast-loan' ? [{ id: 'leo-park', name: 'Leo Park', type: 'person' }] : []),
          ...(slug === 'harbour-signing'
            ? [{ id: 'ana-vale', name: 'Ana Vale', type: 'person' }]
            : [])
        ],
        aiAssisted: false
      };
      const state = pending
        ? 'REVIEW_REQUIRED'
        : status === 'officially_announced'
          ? 'PUBLISHED'
          : 'DEVELOPING';
      const url = 'https://example.org/demo/' + slug,
        publisher = 'Demo · ' + name;
      storySchema.parse({
        ...body,
        id,
        slug,
        version: 1,
        state,
        lastMaterialUpdateAt: last,
        sources: [{ id: source, publisher, url, role: 'origin' }],
        engagement: { upvotes: 0, commentCount: 0 }
      });
      const inserted =
        await tx`insert into stories(id,slug,state) values(${id},${slug},${state}) on conflict(id) do nothing returning id`;
      if (!inserted.length) {
        // Add a revision only for untouched legacy demo rows. Never replace editorial work.
        const [legacy] =
          await tx`select r.body from stories s join story_revisions r on r.story_id=s.id and r.version=s.current_version where s.id=${id} and s.current_version=1 and s.state=${state} and r.approved_by='fixture' and r.body->>'headline'=${headline} for update of s`;
        if (legacy && legacy.body.entities.length === 1 && body.entities.length > 1) {
          await tx`insert into story_revisions(story_id,version,material_at,body,support,approved_by,approved_at)
 select story_id,2,material_at,jsonb_set(body,'{entities}',${tx.json(body.entities)}::jsonb),support,'fixture',now() from story_revisions where story_id=${id} and version=1`;
          await tx`insert into revision_sources values(${id},2,0,${source},'origin')`;
          await tx`update stories set current_version=2 where id=${id}`;
        }
        continue;
      }
      await tx`insert into sources(id,publisher,domain,origin_group,locale,owner_name,method,parser_version,coverage,enabled,review_state,terms_ref,reviewed_by,reviewed_at,allow_links,allow_summary)
 values(${id},${publisher},'example.org',${id},'en-AU','development','fixture','1',array['demo'],true,'approved','synthetic-only','fixture',now(),true,true)`;
      await tx`insert into source_items values(${id},${id},${url})`;
      await tx`insert into source_revisions(id,item_id,checksum) values(${source},${id},${digest(url)})`;
      const support = [{ claimId: claim, sourceId: source, locator: 'demo:paragraph-1' }];
      await tx`insert into story_revisions(story_id,version,material_at,body,support,approved_by,approved_at) values(${id},1,${last},${tx.json(body)},${tx.json(support)},${pending ? null : 'fixture'},case when ${pending} then null else now() end)`;
      await tx`insert into revision_sources values(${id},1,0,${source},'origin')`;
      await tx`update stories set current_version=1 where id=${id}`;
      if (pending) continue;
      await tx`insert into votes(story_id,user_id) select ${id},'demo-voter-'||n from generate_series(1,${(5 - index) * 3}::int)n`;
      await tx`insert into comments(id,story_id,user_id,body) values(gen_random_uuid(),${id},'demo-supporter',${['Will Vale start in the cup final?', 'I would wait for the club announcement.', 'Friday works much better for away supporters.', 'Will there be more accessible seating?', 'When are the minutes due?'][index]})`;
      await tx`insert into rank_events(story_id) values(${id}) on conflict do nothing`;
    }
  });
}
