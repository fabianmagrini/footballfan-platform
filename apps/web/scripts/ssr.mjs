import assert from 'node:assert/strict';
import server from '../dist/server/server.js';
for (const [path, status, expected] of [
  ['/stories/story-matildas-window?utm_source=test', 200, 'Sources'],
  ['/', 200, 'Top'],
  ['/latest', 200, 'Latest'],
  ['/discussed', 200, 'Discussed'],
  ['/stories/matildas-announce-sydney-window-squad', 200, 'Sources'],
  ['/stories/missing', 404, 'Page not found'],
  ['/unknown', 404, 'Page not found']
]) {
  const response = await server.fetch(
    new Request('http://localhost' + path, { headers: { accept: 'text/html' } })
  );
  assert.match(response.headers.get('cache-control') ?? '', /no-store/, path);
  const html = (await response.text()).replace(/<script[^]*?<\/script>/g, '');
  const head = html.split('</head>')[0];
  assert.match(head, /name="robots" content="noindex, nofollow"/);
  assert.equal((head.match(/rel="canonical"/g) ?? []).length, status === 200 ? 1 : 0);
  if (status === 200) {
    const canonical =
      'https://footballfan.com.au' +
      (path.startsWith('/stories/') ? '/stories/matildas-announce-sydney-window-squad' : path);
    assert.ok(head.includes('rel="canonical" href="' + canonical + '"'), path);
    assert.ok(head.includes('property="og:url" content="' + canonical + '"'), path);
    assert.ok(head.includes('name="twitter:card"'), path);
  }
  assert.equal(response.status, status, path);
  assert.ok(html.includes(expected), path);
  if (status === 200) assert.ok(html.includes('Matildas name squad'), path);
  if (status === 200 && path.startsWith('/stories/')) {
    assert.ok(html.includes('href="#source-1"'));
    assert.ok(html.includes('Melbourne to Sydney'));
    assert.ok(html.indexOf('id="event-0"') < html.indexOf('id="event-1"'));
  }
  console.log(status, path);
}

for (const [path, type] of [
  ['/robots.txt', 'text/plain'],
  ['/sitemap.xml', 'application/xml']
]) {
  const result = await server.fetch(new Request('http://localhost' + path));
  assert.equal(result.status, 200);
  assert.ok(result.headers.get('content-type').startsWith(type));
  const body = await result.text();
  if (path.endsWith('xml')) assert.ok(!body.includes('<loc>'));
  else assert.ok(body.includes('Disallow: /'));
}
