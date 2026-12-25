import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
export const Route = createFileRoute('/sign-in')({ component: Callback });
function Callback() {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    void import('../login')
      .then(({ manager }) => manager().signinPopupCallback())
      .catch(() => setFailed(true));
  }, []);
  return (
    <p role="status">
      {failed ? 'Sign-in failed. Close this window and retry.' : 'Completing sign-in…'}
    </p>
  );
}
