import { configuration, signIn } from '../identity';
import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
export const Route = createFileRoute('/sign-in')({
  headers: () => ({ 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'private, no-store' }),
  component: Callback
});
function Callback() {
  const [failed, setFailed] = useState(false);
  const [entry, setEntry] = useState(false);
  useEffect(() => {
    if (!location.search) {
      setEntry(true);
      return;
    }
    void Promise.all([import('../login'), configuration()])
      .then(([{ manager }, config]) => {
        if (config.mode === 'disabled') throw Error();
        return manager(config.mode === 'auth0' ? config : undefined).signinPopupCallback();
      })
      .catch(() => setFailed(true));
  }, []);
  if (entry)
    return (
      <section>
        <h1>Private access</h1>
        <p>Use the account approved for your invitation.</p>
        <button
          onClick={() =>
            void configuration()
              .then((config) => signIn(config, 'reader'))
              .then(() => location.replace('/'))
              .catch(() => setFailed(true))
          }
        >
          Sign in to read
        </button>
        {failed && <p role="alert">Access unavailable. Check your invitation or try again.</p>}
      </section>
    );
  return (
    <p role="status">
      {failed ? 'Sign-in failed. Close this window and retry.' : 'Completing sign-in…'}
    </p>
  );
}
