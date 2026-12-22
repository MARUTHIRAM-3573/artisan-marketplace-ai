import { apiClient } from '@/services/api/client';
import { apiEndpoints } from '@/services/api/endpoints';
import { ApiClientError } from '@/services/api/errors';
import type { AuthSession, User, UserRole } from '@/types/user';

export interface LoginCredentials {
  email: string;
  password: string;
  role: UserRole;
}

export interface RegistrationDetails extends LoginCredentials {
  name: string;
}

export interface AuthService {
  login(credentials: LoginCredentials): Promise<AuthSession>;
  register(details: RegistrationDetails): Promise<AuthSession>;
}

interface BackendUserResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  preferredLanguage?: string;
  createdAt?: string;
}

interface BackendAuthResponse {
  user: BackendUserResponse;
  token?: string;
  accessToken?: string;
}

export function createPrototypeSession(name: string, email: string, role: UserRole): AuthSession {
  return {
    accessToken: `prototype-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    user: { id: `local-${email.toLowerCase()}`, name, email: email.trim().toLowerCase(), role },
  };
}

export const mockAuthApi: AuthService = {
  async login({ email, role }) {
    return createPrototypeSession(email.split('@')[0] || 'Artisan', email, role);
  },
  async register({ name, email, role }) {
    return createPrototypeSession(name.trim(), email, role);
  },
};

export const realAuthApi: AuthService = {
  async login({ email, password, role }) {
    try {
      const res = await apiClient<BackendAuthResponse>(apiEndpoints.auth.login, {
        method: 'POST',
        body: { email: email.trim().toLowerCase(), password },
      });

      const token = res.token || res.accessToken || '';
      const normalizedRole = (res.user?.role?.toLowerCase() as UserRole) || 'buyer';

      return {
        accessToken: token,
        user: {
          id: String(res.user.id),
          name: res.user.name,
          email: res.user.email,
          role: normalizedRole,
        },
      };
    } catch (err) {
      if (err instanceof ApiClientError && (err.code === 'network' || err.code === 'configuration')) {
        return mockAuthApi.login({ email, password, role });
      }
      throw err;
    }
  },

  async register({ name, email, password, role }) {
    try {
      const res = await apiClient<BackendAuthResponse>(apiEndpoints.auth.register, {
        method: 'POST',
        body: {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          role: role.toUpperCase(),
        },
      });

      const token = res.token || res.accessToken || '';
      const normalizedRole = (res.user?.role?.toLowerCase() as UserRole) || 'buyer';

      return {
        accessToken: token,
        user: {
          id: String(res.user.id),
          name: res.user.name,
          email: res.user.email,
          role: normalizedRole,
        },
      };
    } catch (err) {
      if (err instanceof ApiClientError && (err.code === 'network' || err.code === 'configuration')) {
        return mockAuthApi.register({ name, email, password, role });
      }
      throw err;
    }
  },
};

export async function getCurrentUser(): Promise<User> {
  const res = await apiClient<BackendUserResponse>(apiEndpoints.auth.me, {
    method: 'GET',
  });
  return {
    id: String(res.id),
    name: res.name,
    email: res.email,
    role: (res.role?.toLowerCase() as UserRole) || 'buyer',
  };
}

export async function updateUserProfile(data: { name?: string; preferredLanguage?: string }): Promise<User> {
  const res = await apiClient<BackendUserResponse>(apiEndpoints.users.me, {
    method: 'PATCH',
    body: data,
  });
  return {
    id: String(res.id),
    name: res.name,
    email: res.email,
    role: (res.role?.toLowerCase() as UserRole) || 'buyer',
  };
}

export const authApi: AuthService = realAuthApi;
