import type { User } from '@/types/user';

export function getAuthRedirect(user: User | null, firstSegment?: string): string | null {
  const isAuthRoute = firstSegment === '(auth)';
  const isBuyerRoute = firstSegment === '(buyer)';
  const isArtisanRoute = firstSegment === '(artisan)';

  if (!user) return isAuthRoute ? null : '/(auth)/login';
  if (user.role === 'buyer') return isBuyerRoute ? null : '/(buyer)';
  return isArtisanRoute ? null : '/(artisan)';
}
