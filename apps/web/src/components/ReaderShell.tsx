import { AccountControls } from './PrivateLogin';
import { useAccess, useIdentity, signOut } from '../identity';
import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

export function ReaderShell({ children }: { children: ReactNode }) {
  const identity = useIdentity();
  const access = useAccess(identity.mode);
  return (
    <div className="reader">
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="masthead">
        <div className="wrap masthead-inner">
          <Link className="brand" to="/" aria-label="Football Fan home">
            <svg aria-hidden="true" width="36" height="36" viewBox="0 0 36 36" fill="none">
              <rect width="36" height="36" rx="9" fill="#c4fa75" />
              <path d="M9 28V8h18l-3 5H14v3h9l-3 5h-6v7z" fill="#073b2c" />
            </svg>
            <span>
              Football <span>Fan</span>
            </span>
          </Link>
          <nav aria-label="Primary">
            <Link to="/" activeOptions={{ exact: true }}>
              Top
            </Link>
            <Link to="/latest">Latest</Link>
            <Link to="/discussed">Discussed</Link>
            <Link to="/following">Following</Link>
            <Link to="/search">Search</Link>
          </nav>
          {typeof access === 'object' && access.editorial && (
            <Link to="/editorial">Editorial workspace</Link>
          )}
          {identity.mode === 'better-auth' && location.pathname !== '/sign-in' && (
            <a href="#account">Account</a>
          )}
          <span className="demo">Fictional demo data</span>
        </div>
      </header>
      <main className="wrap" id="content" tabIndex={-1}>
        {access === 'expired' && (
          <p role="alert">
            Session expired. <a href="/sign-in">Sign in again</a>
          </p>
        )}
        {access === 'offline' && <p role="status">Account service unavailable. Try again later.</p>}
        {typeof access === 'object' && !access.participate && (
          <p className="access-note">Read-only access · You can read stories and discussions.</p>
        )}
        {children}
      </main>
      <footer id="account">
        <div className="wrap footer-inner">
          <strong>footballfan.com.au</strong>
          {identity.mode === 'better-auth' && location.pathname !== '/sign-in' && (
            <div>
              <h2>Account</h2>
              <p>
                Leave this site to end this browser session. Sign out all devices to revoke other
                sessions.
              </p>
              <AccountControls />
              <div id="participation-account" />
            </div>
          )}
          {identity.mode === 'better-auth' && location.pathname !== '/sign-in' && (
            <button
              onClick={() =>
                void signOut('', 'reader')
                  .then(() => location.replace('/sign-in'))
                  .catch(() => alert('Sign-out failed. Please retry.'))
              }
            >
              Leave private site
            </button>
          )}
          <a href="#content">Back to content ↑</a>
        </div>
      </footer>
    </div>
  );
}
