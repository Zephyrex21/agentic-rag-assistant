import { lazy, Suspense, useEffect, useState } from 'react';
import { onGuestLimitReached } from '../lib/api';
import { useAuth } from '../context/AuthContext';
const AuthModal = lazy(() => import('./auth/AuthModal').then(m => ({ default: m.AuthModal })));

/** Opens the sign-in dialog when the server enforces the guest limit. Closing it allows browsing, not additional questions. */
export function GuestLimitGate() {
  const [open, setOpen] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    return onGuestLimitReached(() => { setInitialized(true); setOpen(true); });
  }, []);

  // Belt-and-suspenders: if signing in ever resolves without the usual
  // full-page reload (see AuthContext's verifyOtp), don't leave a
  // forced modal stuck open in front of an now-signed-in person.
  useEffect(() => {
    if (user) setOpen(false);
  }, [user]);

  return initialized ? <Suspense fallback={null}><AuthModal open={open} onOpenChange={setOpen} forced /></Suspense> : null;
}
