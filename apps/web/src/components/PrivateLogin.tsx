import { useEffect, useRef, useState } from 'react';
import { google, exchange, setup, confirm, revokeDevices } from '../managed';
export function PrivateLogin() {
  const [failed, setFailed] = useState(false),
    [busy, setBusy] = useState(false);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (location.search === '?failed=1') setFailed(true);
    if (location.search === '?complete=1') {
      setBusy(true);
      void exchange('reader')
        .then(() => location.replace('/'))
        .catch(() => {
          setBusy(false);
          setFailed(true);
        });
    }
  }, []);
  return (
    <section>
      <h1>Private access</h1>
      <p>Use your invited Google account. Existing members can leave the invitation field empty.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setBusy(true);
          const value = new FormData(e.currentTarget).get('invitation');
          e.currentTarget.reset();
          void google(typeof value === 'string' ? value.trim() : '').catch(() => {
            setBusy(false);
            setFailed(true);
          });
        }}
      >
        <label>
          Invitation code
          <input type="password" name="invitation" autoComplete="off" />
        </label>
        <button disabled={busy}>Continue with Google</button>
      </form>
      {busy && <p role="status">Completing sign-in…</p>}
      {failed && (
        <p role="alert">Access unavailable. Check the invitation or contact the operator.</p>
      )}
    </section>
  );
}
export function AccountControls() {
  const [seed, setSeed] = useState(''),
    [error, setError] = useState(false);
  return (
    <details
      onToggle={(e) => {
        if (!e.currentTarget.open) setSeed('');
      }}
    >
      <summary>Account security</summary>
      <button onClick={() => void revokeDevices().catch(() => setError(true))}>
        Sign out all devices
      </button>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError(false);
          const field = new FormData(e.currentTarget).get('code');
          const value = typeof field === 'string' ? field.trim() : '';
          e.currentTarget.reset();
          void (seed ? confirm(value) : setup(value).then(setSeed)).catch(() => setError(true));
        }}
      >
        {seed && (
          <p>
            Enter this key in your authenticator. Keep it private. <code>{seed}</code>
          </p>
        )}
        <label>
          {seed ? 'Authenticator code' : 'Staff setup ticket'}
          <input type="password" name="code" autoComplete="off" required />
        </label>
        <button>{seed ? 'Confirm setup' : 'Set up authenticator'}</button>
      </form>
      {error && <p role="alert">Action failed. Try a fresh code or contact the operator.</p>}
    </details>
  );
}
