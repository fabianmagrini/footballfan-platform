// Fixed loopback authority. Never proxy caller-supplied hosts or follow redirects.
export async function localApi(request, requestId, send = fetch) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/v1/')) return new Response(null, { status: 404 });
  const headers = new Headers({ 'x-request-id': requestId, 'accept-encoding': 'identity' });
  for (const name of [
    'origin',
    'x-ff-session',
    'accept',
    'content-type',
    'authorization',
    'idempotency-key',
    'x-confirm-closure',
    'if-match'
  ]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const sessionRoute = /^\/api\/v1\/auth\/(community|editorial)$/.exec(url.pathname);
  if (headers.has('x-ff-session')) {
    const cookies = request.headers
      .get('cookie')
      ?.split(/;\s*/)
      .filter((part) => /^__Host-ff-(community|editorial)=[\w-]{43}$/.test(part));
    if (cookies?.length) headers.set('cookie', cookies.join('; '));
  }
  const upstream = await send('http://127.0.0.1:3001' + url.pathname + url.search, {
    headers,
    method: request.method,
    body: request.body,
    duplex: 'half',
    redirect: 'error',
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(15000)])
  }).catch(() => new Response(null, { status: 503 }));
  const output = new Headers({ 'cache-control': 'private, no-store' });
  for (const name of ['content-type', 'x-reader-version', 'retry-after', 'etag']) {
    const value = upstream.headers.get(name);
    if (value) output.set(name, value);
  }
  if (sessionRoute && upstream.ok && ['POST', 'DELETE'].includes(request.method)) {
    const cookie = upstream.headers.get('set-cookie');
    const name = '__Host-ff-' + sessionRoute[1] + '=';
    if (
      cookie?.startsWith(name) &&
      /^(?:[\w-]{43})?; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=\d+$/.test(
        cookie.slice(name.length)
      )
    )
      output.set('set-cookie', cookie);
  }
  return new Response(upstream.body, { status: upstream.status, headers: output });
}
