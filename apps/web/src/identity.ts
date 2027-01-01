import { capabilities, exchange } from './managed';
import { useEffect, useState } from 'react';
import { signInConfig, type Surface, type SignInConfig } from '@footballfan/contracts';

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
  if (config.mode !== 'better-auth') throw Error('Sign-in unavailable.');
  return exchange(area);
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

export function useAccess(mode: SignInConfig['mode']) {
  const [access, set] = useState<
    Awaited<ReturnType<typeof capabilities>> | 'expired' | 'offline'
  >();
  useEffect(() => {
    let current = true;
    if (mode === 'better-auth' && location.pathname !== '/sign-in')
      void capabilities()
        .then((v) => {
          if (current) set(v);
        })
        .catch((e) => {
          if (current) set(e instanceof Error && e.message === '401' ? 'expired' : 'offline');
        });
    return () => {
      current = false;
    };
  }, [mode]);
  return mode === 'better-auth' ? access : undefined;
}
