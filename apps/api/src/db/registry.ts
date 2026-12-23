import type postgres from 'postgres';
export interface Registration {
  id: string;
  publisher: string;
  domain: string;
  originGroup: string;
  locale: string;
  owner: string;
  method: 'fixture' | 'rss' | 'atom' | 'api' | 'official';
  feedUrl: string | null;
  cadenceSeconds: number | null;
  parserVersion: string;
  coverage: string[];
}
export class SourceRegistry {
  constructor(private readonly db: postgres.Sql) {}
  async register(s: Registration) {
    for (const field of [s.id, s.publisher, s.originGroup, s.owner, s.parserVersion, s.locale])
      if (!field.trim()) throw Error('Missing registry metadata');
    if (!/^[a-z0-9.-]+\.[a-z]+$/.test(s.domain)) throw Error('Invalid domain');
    if (s.method !== 'fixture') {
      const u = new URL(s.feedUrl ?? '');
      if (
        u.protocol !== 'https:' ||
        u.hostname !== s.domain ||
        u.username ||
        u.password ||
        !s.cadenceSeconds
      )
        throw Error('Invalid feed');
    }
    await this
      .db`insert into sources(id,publisher,domain,origin_group,locale,owner_name,method,feed_url,cadence_seconds,parser_version,coverage)
 values(${s.id},${s.publisher},${s.domain},${s.originGroup},${s.locale},${s.owner},${s.method},${s.feedUrl},${s.cadenceSeconds},${s.parserVersion},${s.coverage})`;
  }
  async disable(id: string) {
    await this.db`update sources set enabled=false where id=${id}`;
  }
  async fetchable() {
    return this.db`select id,feed_url,cadence_seconds from pollable_sources order by id`;
  }
}
