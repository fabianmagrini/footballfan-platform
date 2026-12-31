import { deny, publicOrigin } from './access.mjs';

const cookies = /^(?:__Host-ff-(?:reader|community|editorial)|__Secure-ffba\.[\w.-]+)=/;
const outcomes = ['/sign-in?complete=1', '/sign-in?failed=1'];

export function runOrigin(value) {
  if (
    typeof value !== 'string' ||
    !/^https:\/\/[a-z][a-z0-9-]*-\d+\.australia-southeast1\.run\.app$/.test(value) ||
    value.includes('---')
  )
    throw Error('Expected untagged Sydney service');
  return value;
}

function browserResponse(upstream, path, method) {
  const { status } = upstream;
  const headers = new Headers({
    'cache-control': 'private, no-store',
    'referrer-policy': 'no-referrer',
    'x-robots-tag': 'noindex, nofollow',
    'x-content-type-options': 'nosniff'
  });
  if (upstream.redirected || status >= 500) return deny(503);
  if (status >= 300 && status < 400) {
    const location = upstream.headers.get('location');
    const callback = path === '/api/v1/identity/callback/google';
    const story = /^\/stories\/[a-z0-9]+(?:-[a-z0-9]+)*$/;
    const alias =
      method === 'GET' &&
      status === 307 &&
      story.test(path) &&
      story.test(location) &&
      path !== location;
    const login =
      status === 303 && (callback ? outcomes.includes(location) : location === '/sign-in');
    if (!alias && !login) return deny(503);
    headers.set('location', location);
  }
  for (const key of [
    'content-type',
    'etag',
    'x-ff-private',
    'x-request-id',
    'x-reader-version',
    'content-security-policy',
    'x-frame-options'
  ]) {
    const value = upstream.headers.get(key);
    if (value) headers.set(key, value);
  }
  const values = upstream.headers.getSetCookie?.() ?? upstream.headers.getAll('Set-Cookie');
  for (const value of values) {
    if (
      cookies.test(value) &&
      /;\s*Secure(?:;|$)/i.test(value) &&
      /;\s*HttpOnly(?:;|$)/i.test(value) &&
      !/;\s*Domain\s*=/i.test(value)
    )
      headers.append('set-cookie', value);
  }
  return new Response(upstream.body, { status, headers });
}

export async function proxy(request, origin, send) {
  try {
    const url = new URL(request.url);
    const { method } = request;
    if (
      !['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'PATCH'].includes(method) ||
      request.headers.has('upgrade') ||
      url.pathname.startsWith('//') ||
      /%2f|%5c/i.test(url.pathname)
    )
      return deny();
    const source = request.headers.get('origin');
    if ((source !== null || !['GET', 'HEAD'].includes(method)) && source !== publicOrigin)
      return deny();
    const headers = new Headers({ 'accept-encoding': 'identity' });
    for (const key of [
      'origin',
      'accept',
      'content-type',
      'x-ff-session',
      'idempotency-key',
      'x-confirm-closure',
      'if-match'
    ]) {
      const value = request.headers.get(key);
      if (value) headers.set(key, value);
    }
    const filtered = request.headers
      .get('cookie')
      ?.split(/;\s*/)
      .filter((v) => cookies.test(v));
    if (filtered?.length) headers.set('cookie', filtered.join('; '));
    const target = runOrigin(origin) + url.pathname + url.search;
    const response = await send(target, {
      method,
      headers,
      body: request.body,
      duplex: 'half',
      redirect: 'manual',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(20000)])
    });
    return browserResponse(response, url.pathname, method);
  } catch {
    return deny(503);
  }
}
