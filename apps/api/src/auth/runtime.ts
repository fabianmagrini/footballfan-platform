import { provider as settings, verifyAuth0 } from './auth0.js';
import type { IdentityProvider } from './identity.js';

export function provider() {
  const config = settings();
  if (!config) return undefined;
  const adapter: IdentityProvider = {
    ...config,
    allowBearer: true,
    verify: (area, header) => verifyAuth0(config, area, header)
  };
  return { ...adapter, publicConfig: { mode: 'auth0' as const, ...config } };
}
