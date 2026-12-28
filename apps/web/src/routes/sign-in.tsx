import { PrivateLogin } from '../components/PrivateLogin';
import { createFileRoute } from '@tanstack/react-router';
export const Route = createFileRoute('/sign-in')({
  headers: () => ({ 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'private, no-store' }),
  component: PrivateLogin
});
