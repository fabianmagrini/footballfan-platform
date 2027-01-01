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
  const [deadline, setDeadline] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [feedback, setFeedback] = useState('');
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
  useEffect(() => {
    if (!seed) return;
    function tick() {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSeconds(left);
      if (!left) {
        setSeed('');
        setFeedback('Setup expired. Discard the key.');
      }
    }
    tick();
    const clock = setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(clock);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [seed, deadline]);
  async function change(kind: 'enroll' | 'confirm' | 'revoke', operation: () => Promise<void>) {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    setStatus('');
    setFeedback('');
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
    } catch (error) {
      if (kind === 'confirm' && error instanceof Error) {
        if (error.message === '403')
          return setFeedback('Incorrect or reused code. Wait for the next code.');
        if (error.message === '429') return setFeedback('Too many attempts. Wait five minutes.');
        if (error.message === '410') {
          setSeed('');
          return setFeedback('Setup expired. Discard the key.');
        }
      }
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
              const { key, expiresAt } = await setup(value);
              setDeadline(Date.parse(expiresAt));
              if (form.closest('details')?.open) setSeed(key);
              else setWarning(notice);
            }
          });
        }}
      >
        {feedback && <p role="status">{feedback}</p>}
        {!seed && deadline > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setDeadline(0);
              setFeedback('Request a fresh setup ticket from the operator and sign in again.');
            }}
          >
            Restart setup
          </button>
        )}
        {seed && (
          <>
            <span role="timer">{seconds} seconds remaining</span>
            <span role="status">
              {seconds > 0 && seconds <= 60 ? 'Less than one minute remaining.' : ''}
            </span>
          </>
        )}
        {seed && (
          <p>
            Enter this key in your authenticator. Keep it private. <code>{seed}</code>
          </p>
        )}
        <label>
          {seed ? 'Authenticator code' : 'Staff setup ticket'}
          <input
            key={seed ? 'factor' : 'ticket'}
            type="password"
            name="code"
            autoComplete="off"
            required
            disabled={busy}
          />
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
