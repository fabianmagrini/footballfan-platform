import { registrySnapshot } from '@footballfan/contracts';

export async function capture(db) {
  const rows =
    await db`select id,domain,method,review_state,terms_ref,policy_version::text as version,reviewed_at,reviewed_by,allow_links,allow_fetch,allow_headline,allow_summary,allow_ai from sources where enabled order by id`;
  return registrySnapshot.parse({
    capturedAt: new Date().toISOString(),
    sources: rows.map((row) => {
      if (row.review_state !== 'approved') throw Error('Unapproved source');
      return {
        id: row.id,
        domain: row.domain,
        method: row.method,
        terms: row.terms_ref,
        version: row.version,
        reviewedAt: row.reviewed_at.toISOString(),
        reviewer: row.reviewed_by,
        enabledUses: ['links', 'fetch', 'headline', 'summary', 'ai'].filter(
          (use) => row['allow_' + use]
        )
      };
    })
  });
}
