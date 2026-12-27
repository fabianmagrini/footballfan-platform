import { useEffect, useState } from 'react';
import {
  signInConfig,
  sessionReceipt,
  type Surface,
  type SignInConfig
} from '@footballfan/contracts';

export async function configuration() {
  const response = await fetch('/api/v1/auth/config', {
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(5000)
  });
  if (!response.ok) throw Error('Identity unavailable');
  return signInConfig.parse(await response.json());
}
export function useIdentity() {
  const [config, setConfig] = useState<SignInConfig>({ mode: 'disabled' });
  useEffect(() => {
    let current = true;
    void configuration()
      .then((value) => {
        if (current) setConfig(value);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, []);
  return config;
}
const prefix = 'session:';
export function headersFor(token: string): Record<string, string> {
  if (!token) return {};
  return token.startsWith(prefix)
    ? { 'X-FF-Session': token.slice(prefix.length) }
    : { Authorization: 'Bearer ' + token };
}
export async function signIn(config: SignInConfig, area: Surface | 'reader') {
  if (config.mode === 'disabled' || (config.mode === 'local' && area !== 'community'))
    throw Error('Sign-in unavailable.');
  const { manager } = await import('./login');
  const client = manager(
    config.mode === 'auth0' ? config : undefined,
    area === 'reader' ? 'community' : area
  );
  const user = await client.signinPopup();
  if (config.mode === 'local') return user.access_token;
  try {
    const response = await fetch('/api/v1/auth/' + area, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + user.access_token },
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw Error(String(response.status));
    if (area === 'reader') return '';
    return prefix + sessionReceipt.parse(await response.json()).proof;
  } finally {
    await client.removeUser();
  }
}
export async function signOut(token: string, area: Surface | 'reader') {
  if (area !== 'reader' && !token.startsWith(prefix)) return;
  const response = await fetch('/api/v1/auth/' + area, {
    method: 'DELETE',
    headers: headersFor(token),
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok && response.status !== 401) throw Error('Sign-out failed. Please retry.');
}
