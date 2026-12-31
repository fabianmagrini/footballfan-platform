function primary(request) {
  const parts = (request.headers.get('cookie') ?? '')
    .split(/;\s*/)
    .filter((c) => /^__Secure-ffba\.[\w.-]+=/.test(c));
  return parts.join('; ');
}
const identityRoutes = new Set([
  'POST start',
  'GET callback/google',
  'POST enroll',
  'POST confirm',
  'POST revoke',
  'GET status'
]);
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
  const identity = url.pathname.startsWith('/api/v1/identity/');
  const callback = identity && url.pathname === '/api/v1/identity/callback/google';
  if (
    identity &&
    !identityRoutes.has(request.method + ' ' + url.pathname.slice('/api/v1/identity/'.length))
  )
    return new Response(null, { status: 404 });
  const sessionRoute = /^\/api\/v1\/auth\/(community|editorial|reader)$/.exec(url.pathname);
  if (sessionRoute?.[1] === 'reader') {
    const cookie = readerCookie(request);
    if (cookie) headers.set('cookie', cookie);
  } else if (headers.has('x-ff-session')) {
    const cookies = request.headers
      .get('cookie')
      ?.split(/;\s*/)
      .filter((part) => /^__Host-ff-(community|editorial)=[\w-]{43}$/.test(part));
    if (cookies?.length) headers.set('cookie', cookies.join('; '));
  }
  if ((identity || sessionRoute || headers.has('x-ff-session')) && primary(request))
    headers.set('cookie', [headers.get('cookie'), primary(request)].filter(Boolean).join('; '));
  const upstream = await send('http://127.0.0.1:3001' + url.pathname + url.search, {
    headers,
    method: request.method,
    body: request.body,
    duplex: 'half',
    redirect: callback ? 'manual' : 'error',
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(15000)])
  }).catch(() => new Response(null, { status: 503 }));
  const output = new Headers({ 'cache-control': 'private, no-store' });
  for (const name of ['content-type', 'x-reader-version', 'retry-after', 'etag']) {
    const value = upstream.headers.get(name);
    if (value) output.set(name, value);
  }
  if (callback) {
    const next = upstream.headers.get('location');
    if (upstream.status !== 303 || !['/sign-in?complete=1', '/sign-in?failed=1'].includes(next))
      return new Response(null, { status: 503, headers: output });
    output.set('location', next);
  }
  if (identity || sessionRoute?.[1] === 'reader') {
    for (const value of upstream.headers.getSetCookie()) {
      if (
        /^__Secure-ffba\.[\w.-]+=/.test(value) &&
        /;\s*Secure(?:;|$)/i.test(value) &&
        /;\s*HttpOnly(?:;|$)/i.test(value) &&
        !/;\s*Domain=/i.test(value)
      )
        output.append('set-cookie', value);
    }
  }
  if (sessionRoute && upstream.ok && ['POST', 'DELETE'].includes(request.method)) {
    const cookie = upstream.headers.getSetCookie().find((c) => c.startsWith('__Host-ff-'));
    const name = '__Host-ff-' + sessionRoute[1] + '=';
    if (
      cookie?.startsWith(name) &&
      /^(?:[\w-]{43})?; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=\d+$/.test(
        cookie.slice(name.length)
      )
    )
      output.append('set-cookie', cookie);
  }
  return new Response(upstream.body, { status: upstream.status, headers: output });
}

function readerCookie(request) {
  const matches = request.headers
    .get('cookie')
    ?.split(/;\s*/)
    .filter((c) => c.startsWith('__Host-ff-reader='));
  if (matches?.length === 1 && /^__Host-ff-reader=[\w-]{43}$/.test(matches[0])) return matches[0];
}

export async function privateAccess(request, dispatch, send = fetch) {
  const path = new URL(request.url).pathname;
  const route = request.method + ' ' + path;
  const headers = {
    'cache-control': 'private, no-store',
    'x-robots-tag': 'noindex, nofollow',
    'referrer-policy': 'no-referrer',
    'x-frame-options': 'DENY'
  };
  const open = [
    'GET /sign-in',
    'POST /api/v1/identity/start',
    'GET /api/v1/identity/callback/google',
    'POST /api/v1/identity/revoke',
    'GET /api/v1/auth/config',
    'POST /api/v1/auth/reader',
    'DELETE /api/v1/auth/reader'
  ];
  if (!open.includes(route)) {
    const cookie = readerCookie(request);
    let status = 401;
    if (cookie) {
      try {
        const check = await send('http://127.0.0.1:3001/api/v1/auth/reader', {
          headers: { cookie: [cookie, primary(request)].filter(Boolean).join('; ') },
          redirect: 'error',
          signal: AbortSignal.any([request.signal, AbortSignal.timeout(4000)])
        });
        status = check.status;
        await check.body?.cancel();
      } catch {
        status = 503;
      }
    }
    if (status !== 204) {
      if (![401, 403].includes(status)) status = 503;
      if (!path.startsWith('/api/') && request.method === 'GET' && status !== 503)
        return new Response(null, { status: 303, headers: { ...headers, location: '/sign-in' } });
      return new Response(null, { status, headers: { ...headers, 'x-ff-private': 'denied' } });
    }
  }
  const response = await dispatch();
  for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
  return response;
}

// No origin calls, redirects, cookies, scripts or references to packaged assets.
// A gateway can serve this response even when the entire revision is offline.
export function maintenanceResponse(request) {
  const url = new URL(request.url);
  const page =
    request.method === 'GET' &&
    !url.pathname.startsWith('/api/') &&
    (request.headers.get('accept') ?? '').includes('text/html');
  const body = page
    ? '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FootballFan maintenance</title><main><h1>FootballFan is undergoing maintenance</h1><p>Please return later. If you were saving a change, check its status before submitting it again.</p></main></html>'
    : '{"message":"Service temporarily unavailable"}';
  return new Response(request.method === 'HEAD' ? null : body, {
    status: 503,
    headers: {
      'Content-Type': page ? 'text/html; charset=utf-8' : 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex'
    }
  });
}

export function maintenanceEnabled(env) {
  if (env.FF_MAINTENANCE === undefined || env.FF_MAINTENANCE === 'false') return false;
  if (env.FF_PROFILE !== 'personal' || env.FF_MAINTENANCE !== 'true')
    throw Error('Invalid Personal maintenance configuration');
  return true;
}
