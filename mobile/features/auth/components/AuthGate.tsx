import { useEffect, type PropsWithChildren } from 'react';
import { useRouter, useSegments, type Href } from 'expo-router';
import { LoadingState } from '@/components/feedback/LoadingState';
import { useAuth } from '@/state/auth/AuthContext';
import { getAuthRedirect } from '../utils/routeGuard';

export function AuthGate({ children }: PropsWithChildren) {
  const { user, isRestoring } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (isRestoring) return;
    const redirect = getAuthRedirect(user, segments[0]);
    if (redirect) router.replace(redirect as Href);
  }, [isRestoring, router, segments, user]);

  if (isRestoring) return <LoadingState message="Restoring your session…" />;
  return children;
}
