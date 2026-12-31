import { deny } from './access.mjs';
import { proxy, runOrigin } from './proxy.mjs';

// Run IAM authenticates the Worker before dispatch. Never reuse incoming credentials.
export function gateway(env, send = fetch) {
  const app = runOrigin(env.APP_ORIGIN);
  const self = runOrigin(env.GATEWAY_ORIGIN);
  if (self === app) throw Error('Distinct services required');
  const metadata = new URL(
    'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity'
  );
  metadata.searchParams.set('audience', app);
  return (request) => {
    const url = new URL(request.url);
    if (url.host !== new URL(self).host || env.FF_MAINTENANCE !== 'false') return deny(503);
    return proxy(request, app, async (target, init) => {
      const response = await send(metadata.href, {
        headers: { 'Metadata-Flavor': 'Google' },
        redirect: 'error',
        signal: AbortSignal.any([init.signal, AbortSignal.timeout(2500)])
      });
      if (!response.ok || response.headers.get('metadata-flavor') !== 'Google')
        throw Error('Identity unavailable');
      const token = await response.text();
      if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) throw Error('Invalid identity');
      init.headers.set('X-Serverless-Authorization', 'Bearer ' + token);
      return send(target, init);
    });
  };
}
