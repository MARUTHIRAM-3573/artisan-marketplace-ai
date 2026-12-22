import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { authApi, type AuthService, type LoginCredentials, type RegistrationDetails } from '@/features/auth/services/authApi';
import { clearAuthSession, loadAuthSession, saveAuthSession } from '@/services/storage/secureStorage';
import { clearCartStorage } from '@/services/storage/cartStorage';
import type { User } from '@/types/user';

interface AuthContextValue {
  user: User | null;
  isRestoring: boolean;
  login(credentials: LoginCredentials): Promise<void>;
  register(details: RegistrationDetails): Promise<void>;
  logout(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children, service = authApi }: PropsWithChildren<{ service?: AuthService }>) {
  const [user, setUser] = useState<User | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);

  useEffect(() => {
    let mounted = true;

    void loadAuthSession()
      .then((session) => { if (mounted) setUser(session?.user ?? null); })
      .finally(() => { if (mounted) setIsRestoring(false); });

    return () => { mounted = false; };
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    isRestoring,
    async login(credentials) {
      const session = await service.login(credentials);
      await saveAuthSession(session);
      setUser(session.user);
    },
    async register(details) {
      const session = await service.register(details);
      await saveAuthSession(session);
      setUser(session.user);
    },
    async logout() {
      await clearAuthSession();
      await clearCartStorage();
      setUser(null);
    },
  }), [isRestoring, service, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
