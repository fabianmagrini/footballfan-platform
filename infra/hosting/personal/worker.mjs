import { admit } from './access.mjs';
import { proxy } from './proxy.mjs';

export function handle(request, env, resolve) {
  return admit(
    request,
    env,
    () => proxy(request, env.GATEWAY_ORIGIN, (url, init) => env.GATEWAY.fetch(url, init)),
    resolve
  );
}
export default {
  fetch(request, env) {
    return handle(request, env);
  }
};
