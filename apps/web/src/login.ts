import type { Auth0Settings, Surface } from '@footballfan/contracts';
import { UserManager, WebStorageStateStore, InMemoryWebStorage } from 'oidc-client-ts';
export function manager(config?: Auth0Settings, area: Surface = 'community') {
  const authority = config?.issuer ?? String(import.meta.env.VITE_COMMUNITY_ISSUER ?? '');
  const client_id = config?.clientId ?? String(import.meta.env.VITE_COMMUNITY_CLIENT_ID ?? '');
  if (!authority.startsWith('https://') || !client_id) throw Error('Unavailable');
  return new UserManager({
    authority,
    client_id,
    redirect_uri: location.origin + '/sign-in',
    popup_redirect_uri: location.origin + '/sign-in',
    response_type: 'code',
    scope: 'openid email',
    loadUserInfo: false,
    disablePKCE: false,
    extraQueryParams: { audience: 'footballfan-' + area },
    automaticSilentRenew: false,
    userStore: new WebStorageStateStore({ store: new InMemoryWebStorage() }),
    stateStore: new WebStorageStateStore({ store: new InMemoryWebStorage() })
  });
}
