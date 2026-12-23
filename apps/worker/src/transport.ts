import { lookup } from 'node:dns/promises';
import { request } from 'node:https';
import ipaddr from 'ipaddr.js';
import { permittedUrl } from './feed.js';
export interface FeedRequest {
  domain: string;
  feed_url: string;
  etag: string | null;
  modified: string | null;
}
export interface FeedResponse {
  body: string | null;
  etag?: string | undefined;
  modified?: string | undefined;
}

export function pin(addresses: string[]) {
  if (
    !addresses.length ||
    addresses.some((a) => !ipaddr.IPv4.isValid(a) || ipaddr.parse(a).range() !== 'unicast')
  )
    throw Error('Unsafe DNS');
  return addresses[0]!;
}

export async function fetchFeed(source: FeedRequest): Promise<FeedResponse> {
  const url = permittedUrl(source.feed_url, source.domain);
  const signal = AbortSignal.timeout(10000);
  const address = pin((await lookup(url.hostname, { all: true, family: 4 })).map((a) => a.address));
  return new Promise((resolve, reject) => {
    const req = request(
      url,
      {
        agent: false,
        family: 4,
        signal,
        lookup: (_host, _opts, done) => done(null, address, 4),
        headers: {
          'Accept-Encoding': 'identity',
          ...(source.etag ? { 'If-None-Match': source.etag } : {}),
          ...(source.modified ? { 'If-Modified-Since': source.modified } : {})
        }
      },
      (res) => {
        res.on('error', reject);
        const meta = { etag: res.headers.etag, modified: res.headers['last-modified'] };
        if (res.statusCode === 304 && (source.etag || source.modified)) {
          resolve({ ...meta, body: null });
          res.destroy();
          return;
        }
        if (
          res.statusCode !== 200 ||
          (res.headers['content-encoding'] && res.headers['content-encoding'] !== 'identity')
        ) {
          reject(Error('Invalid response'));
          res.destroy();
          return;
        }
        const chunks: Buffer[] = [];
        let bytes = 0;
        res.on('data', (chunk: Buffer) => {
          bytes += chunk.length;
          if (bytes > 524288) {
            res.destroy(Error('Oversize'));
            return;
          }
          chunks.push(chunk);
        });
        res.on('end', () => {
          try {
            resolve({
              ...meta,
              body: new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))
            });
          } catch {
            reject(Error('Invalid UTF-8'));
          }
        });
      }
    );
    req.on('error', reject).end();
  });
}
