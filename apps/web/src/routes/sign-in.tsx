import { configuration } from '../identity';
import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
export const Route = createFileRoute('/sign-in')({
  headers: () => ({ 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'private, no-store' }),
  component: Callback
});
function Callback() {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    void Promise.all([import('../login'), configuration()])
      .then(([{ manager }, config]) => {
        if (config.mode === 'disabled') throw Error();
        return manager(config.mode === 'auth0' ? config : undefined).signinPopupCallback();
      })
      .catch(() => setFailed(true));
  }, []);
  return (
    <p role="status">
      {failed ? 'Sign-in failed. Close this window and retry.' : 'Completing sign-in…'}
    </p>
  );
}
