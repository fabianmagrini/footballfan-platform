import { useEffect, useRef, useState } from 'react';
import { google, exchange, setup, confirm, revokeDevices, checkEnrollment } from '../managed';
export function PrivateLogin() {
  const [failed, setFailed] = useState(false),
    [busy, setBusy] = useState(false);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const result = location.search;
    if (result === '?failed=1' || result === '?complete=1') {
      // Consume the marker before exchange so reload cannot repeat it.
      window.history.replaceState(window.history.state, '', location.pathname);
    }
    if (result === '?failed=1') setFailed(true);
    if (result === '?complete=1') {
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
        <p role="alert">
          Access unavailable. Start a new Google sign-in when service returns. If access is still
          unavailable, contact the operator.
        </p>
      )}
    </section>
  );
}
const pendingSecurity = 'ff.security.pending';
export function AccountControls() {
  const [seed, setSeed] = useState('');
  const [busy, setBusy] = useState(false);
  const [warning, setWarning] = useState('');
  const [status, setStatus] = useState('');
  const active = useRef(false);
  const notice =
    'A security change is unconfirmed. Ask the operator to verify the factor and device sessions before repeating it.';
  useEffect(() => {
    try {
      if (sessionStorage.getItem(pendingSecurity)) setWarning(notice);
    } catch {
      setWarning('Tab storage unavailable. Contact the operator for recovery.');
    }
  }, []);
  async function change(kind: 'enroll' | 'confirm' | 'revoke', operation: () => Promise<void>) {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    setStatus('');
    try {
      try {
        sessionStorage.setItem(pendingSecurity, '1');
      } catch {
        // Storage limitations must never block emergency device revocation.
        setWarning('Tab storage unavailable. Contact the operator for recovery.');
      }
      await operation();
      const pendingSetup = kind === 'enroll' || (kind === 'revoke' && seed !== '');
      if (!warning && !pendingSetup) sessionStorage.removeItem(pendingSecurity);
    } catch {
      setSeed('');
      setWarning(notice);
    } finally {
      active.current = false;
      setBusy(false);
    }
  }
  return (
    <details
      onToggle={(e) => {
        if (!e.currentTarget.open && seed) {
          setSeed('');
          setWarning(notice);
        }
      }}
    >
      <summary>Account security{warning ? ' · Review needed' : ''}</summary>
      <button disabled={busy} onClick={() => void change('revoke', revokeDevices)}>
        Sign out all devices
      </button>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const field = new FormData(e.currentTarget).get('code');
          const value = typeof field === 'string' ? field.trim() : '';
          const form = e.currentTarget;
          form.reset();
          void change(seed ? 'confirm' : 'enroll', async () => {
            if (seed) await confirm(value);
            else {
              const key = await setup(value);
              if (form.closest('details')?.open) setSeed(key);
              else setWarning(notice);
            }
          });
        }}
      >
        {seed && (
          <p>
            Enter this key in your authenticator. Keep it private. <code>{seed}</code>
          </p>
        )}
        <label>
          {seed ? 'Authenticator code' : 'Staff setup ticket'}
          <input type="password" name="code" autoComplete="off" required disabled={busy} />
        </label>
        <button disabled={busy}>{seed ? 'Confirm setup' : 'Set up authenticator'}</button>
      </form>
      {warning && (
        <>
          <p role="alert">{warning}</p>
          <button
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void checkEnrollment()
                .then((enabled) =>
                  setStatus(
                    enabled
                      ? 'Account reports an enabled authenticator.'
                      : 'Account does not report an enabled authenticator.'
                  )
                )
                .catch(() => setStatus('Account status unavailable.'))
                .finally(() => setBusy(false));
            }}
          >
            Check authenticator status
          </button>
          {status && <p role="status">{status} Device sign-out requires separate verification.</p>}
          <button
            disabled={busy}
            onClick={() => {
              try {
                sessionStorage.removeItem(pendingSecurity);
                setWarning('');
                setStatus('');
              } catch {
                setWarning('Tab storage unavailable. Contact the operator for recovery.');
              }
            }}
          >
            Dismiss after operator review
          </button>
        </>
      )}
    </details>
  );
}
