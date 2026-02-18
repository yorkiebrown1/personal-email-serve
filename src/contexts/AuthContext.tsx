import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { verifyTOTP } from '@/lib/totp';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

interface User {
  id: string;
  email: string;
  name?: string;
  createdAt: string;
}

interface TwoFactorAuth {
  enabled: boolean;
  secret?: string;
  backupCodes?: string[];
  usedBackupCodes?: string[];
  enabledAt?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, twoFactorCode?: string) => Promise<{ requiresTwoFactor: boolean }>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  enable2FA: (secret: string, backupCodes: string[]) => Promise<void>;
  disable2FA: (code: string) => Promise<void>;
  get2FAStatus: () => Promise<TwoFactorAuth | null>;
  verify2FACode: (code: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const token = localStorage.getItem('access_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return fetch(`${API_BASE}${path}`, { ...options, headers });
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem('refresh_token');
  if (!refreshToken) return null;

  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) return null;

    const data = await res.json();
    localStorage.setItem('access_token', data.accessToken);
    localStorage.setItem('refresh_token', data.refreshToken);
    return data.accessToken;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const token = localStorage.getItem('access_token');
        if (!token) {
          setLoading(false);
          return;
        }

        // Try to get current user from backend
        let res = await apiFetch('/auth/me');

        // If token expired, try refreshing
        if (res.status === 401 || res.status === 403) {
          const newToken = await refreshAccessToken();
          if (newToken) {
            res = await apiFetch('/auth/me');
          } else {
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            setLoading(false);
            return;
          }
        }

        if (res.ok) {
          const data = await res.json();
          setUser({
            id: String(data.user.id),
            email: data.user.email,
            name: data.user.name,
            createdAt: data.user.createdAt,
          });
        } else {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
        }
      } catch (error) {
        console.error('Failed to load user:', error);
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  const login = async (email: string, password: string, twoFactorCode?: string) => {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, twoFactorCode }),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Invalid email or password');
    }

    const data = await res.json();

    // Store tokens
    localStorage.setItem('access_token', data.accessToken);
    localStorage.setItem('refresh_token', data.refreshToken);

    // Set user
    setUser({
      id: String(data.user.id),
      email: data.user.email,
      name: data.user.name,
      createdAt: data.user.createdAt,
    });

    return { requiresTwoFactor: false };
  };

  const register = async (email: string, password: string, name?: string) => {
    const res = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Registration failed');
    }

    const data = await res.json();

    // Store tokens
    localStorage.setItem('access_token', data.accessToken);
    localStorage.setItem('refresh_token', data.refreshToken);

    // Set user
    setUser({
      id: String(data.user.id),
      email: data.user.email,
      name: data.user.name,
      createdAt: data.user.createdAt,
    });
  };

  const logout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // Even if the API call fails, clear local state
    }
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setUser(null);
  };

  const enable2FA = async (secret: string, backupCodes: string[]) => {
    if (!user) throw new Error('Not authenticated');
    // 2FA setup is managed client-side with TOTP
    // In a full implementation, the secret would be stored server-side
    const key = `2fa_${user.id}`;
    localStorage.setItem(key, JSON.stringify({
      enabled: true,
      secret,
      backupCodes,
      usedBackupCodes: [],
      enabledAt: new Date().toISOString(),
    }));
  };

  const disable2FA = async (code: string) => {
    if (!user) throw new Error('Not authenticated');
    const key = `2fa_${user.id}`;
    const stored = localStorage.getItem(key);
    if (!stored) throw new Error('2FA is not enabled');

    const twoFA: TwoFactorAuth = JSON.parse(stored);
    if (!twoFA.enabled) throw new Error('2FA is not enabled');

    const isBackupCode = twoFA.backupCodes?.includes(code);
    const isUsedBackupCode = twoFA.usedBackupCodes?.includes(code);

    if (isBackupCode && isUsedBackupCode) {
      throw new Error('This backup code has already been used');
    }

    let isValid = false;
    if (isBackupCode && !isUsedBackupCode) {
      isValid = true;
    } else {
      isValid = await verifyTOTP(twoFA.secret!, code);
    }

    if (!isValid) throw new Error('Invalid authentication code');

    localStorage.setItem(key, JSON.stringify({ enabled: false }));
  };

  const get2FAStatus = async (): Promise<TwoFactorAuth | null> => {
    if (!user) return null;
    const key = `2fa_${user.id}`;
    const stored = localStorage.getItem(key);
    if (!stored) return null;
    return JSON.parse(stored);
  };

  const verify2FACode = async (code: string): Promise<boolean> => {
    if (!user) return false;
    const key = `2fa_${user.id}`;
    const stored = localStorage.getItem(key);
    if (!stored) return false;

    const twoFA: TwoFactorAuth = JSON.parse(stored);
    if (!twoFA.enabled || !twoFA.secret) return false;

    return verifyTOTP(twoFA.secret, code);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: !!user,
        enable2FA,
        disable2FA,
        get2FAStatus,
        verify2FACode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
