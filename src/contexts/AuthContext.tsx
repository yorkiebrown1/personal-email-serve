import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { apiClient } from '@/api/client';
import type { User as ApiUser } from '@/api/client';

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

function adaptApiUser(apiUser: ApiUser): User {
  return {
    id: String(apiUser.id),
    email: apiUser.email,
    name: apiUser.name,
    createdAt: apiUser.createdAt,
  };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Restore session from stored token and user data
    const storedUser = apiClient.getStoredUser();
    if (storedUser && apiClient.isAuthenticated()) {
      setUser(adaptApiUser(storedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string, twoFactorCode?: string): Promise<{ requiresTwoFactor: boolean }> => {
    // Note: the backend API does not currently support two-factor authentication;
    // twoFactorCode is accepted for interface compatibility but is not sent to the server.
    void twoFactorCode;
    const response = await apiClient.login(email, password);
    setUser(adaptApiUser(response.user));
    return { requiresTwoFactor: false };
  };

  const register = async (email: string, password: string, name?: string): Promise<void> => {
    const response = await apiClient.register(email, password, name);
    setUser(adaptApiUser(response.user));
  };

  const logout = async (): Promise<void> => {
    await apiClient.logout();
    setUser(null);
  };

  // 2FA is not supported by the backend API — these are stubs
  const enable2FA = async (_secret: string, _backupCodes: string[]): Promise<void> => {
    throw new Error('Two-factor authentication is not supported in this version.');
  };

  const disable2FA = async (_code: string): Promise<void> => {
    throw new Error('Two-factor authentication is not supported in this version.');
  };

  const get2FAStatus = async (): Promise<TwoFactorAuth | null> => {
    return null;
  };

  const verify2FACode = async (_code: string): Promise<boolean> => {
    return false;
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
