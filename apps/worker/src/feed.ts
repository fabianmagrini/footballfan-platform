import { feedSchema } from '@footballfan/contracts';
import { canonicalisePublicUrl } from '@footballfan/domain';
import { SaxesParser } from 'saxes';
import { isIP } from 'node:net';

export function permittedUrl(raw: string, domain: string) {
  const url = new URL(raw);
  if (
    url.protocol !== 'https:' ||
    url.hostname !== domain ||
    url.port ||
    url.username ||
    url.password ||
    isIP(domain) ||
    !domain.includes('.') ||
    domain.endsWith('.') ||
    domain.endsWith('.localhost') ||
    domain.endsWith('.local')
  )
    throw Error('Invalid destination');
  return url;
}

function xml(raw: string, atom: boolean) {
  const parser = new SaxesParser();
  const stack: string[] = [];
  const items: { title: string; url: string }[] = [];
  const parent = atom ? 'feed/entry' : 'rss/channel/item';
  let item = { title: '', url: '' };
  let container = false;
  parser.on('doctype', () => {
    throw Error('Forbidden declaration');
  });
  parser.on('opentag', (tag) => {
    stack.push(tag.name);
    const path = stack.join('/');
    if (stack.length > 24) throw Error('Too deep');
    if (path === (atom ? 'feed' : 'rss/channel')) container = true;
    if (path === parent) item = { title: '', url: '' };
    if (
      path === parent + '/link' &&
      atom &&
      (!tag.attributes.rel || tag.attributes.rel === 'alternate')
    )
      item.url = tag.attributes.href ?? '';
  });
  function append(value: string) {
    const path = stack.join('/');
    if (path === parent + '/title') item.title += value;
    if (!atom && path === parent + '/link') item.url += value;
  }
  parser.on('text', append);
  parser.on('cdata', append);
  parser.on('closetag', () => {
    if (stack.join('/') === parent) items.push(item);
    stack.pop();
  });
  parser.write(raw).close();
  if (!container) throw Error('Wrong format');
  return { items };
}

export function parseFeed(method: string, domain: string, raw: string) {
  if (Buffer.byteLength(raw) > 524288) throw Error('Oversize');
  if (!['rss', 'atom', 'api', 'official'].includes(method)) throw Error('Unsupported adapter');
  const data: unknown =
    method === 'rss' || method === 'atom' ? xml(raw, method === 'atom') : JSON.parse(raw);
  return feedSchema.parse(data).items.map(({ title, url }) => ({
    headline: title.normalize('NFC').replace(/\s+/gu, ' '),
    canonical: canonicalisePublicUrl(permittedUrl(url, domain).href)
  }));
}
