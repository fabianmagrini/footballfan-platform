import { AccountControls } from './PrivateLogin';
import { useIdentity, signOut } from '../identity';
import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

export function ReaderShell({ children }: { children: ReactNode }) {
  const identity = useIdentity();
  return (
    <div className="reader">
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="masthead">
        <div className="wrap masthead-inner">
          <Link className="brand" to="/" aria-label="Football Fan home">
            <svg aria-hidden="true" width="36" height="36" viewBox="0 0 36 36" fill="none">
              <rect width="36" height="36" rx="9" fill="currentColor" />
              <path d="M9 28V8h18l-3 5H14v3h9l-3 5h-6v7z" fill="#c4fa75" />
            </svg>
            <span>
              football <span>fan</span>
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
          <span className="demo">Fictional demo data</span>
        </div>
      </header>
      <main className="wrap" id="content" tabIndex={-1}>
        {children}
      </main>
      <footer>
        <div className="wrap footer-inner">
          <strong>footballfan.com.au</strong>
          {identity.mode === 'better-auth' && location.pathname !== '/sign-in' && (
            <AccountControls />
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
