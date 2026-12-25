import { UserManager, WebStorageStateStore, InMemoryWebStorage } from 'oidc-client-ts';
export function manager() {
  const authority = String(import.meta.env.VITE_COMMUNITY_ISSUER ?? '');
  const client_id = String(import.meta.env.VITE_COMMUNITY_CLIENT_ID ?? '');
  if (!authority.startsWith('https://') || !client_id) throw Error('Unavailable');
  return new UserManager({
    authority,
    client_id,
    redirect_uri: location.origin + '/sign-in',
    popup_redirect_uri: location.origin + '/sign-in',
    response_type: 'code',
    scope: 'openid email',
    extraQueryParams: { audience: 'footballfan-community' },
    automaticSilentRenew: false,
    userStore: new WebStorageStateStore({ store: new InMemoryWebStorage() }),
    stateStore: new WebStorageStateStore({ store: new InMemoryWebStorage() })
  });
}
