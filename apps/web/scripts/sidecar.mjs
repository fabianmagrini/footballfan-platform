// Fixed loopback authority. Never proxy caller-supplied hosts or follow redirects.
export async function localApi(request, requestId, send = fetch) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/v1/')) return new Response(null, { status: 404 });
  const headers = new Headers({ 'x-request-id': requestId, 'accept-encoding': 'identity' });
  for (const name of [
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
  return new Response(upstream.body, { status: upstream.status, headers: output });
}
