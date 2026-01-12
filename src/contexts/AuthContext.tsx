import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { verifyTOTP } from '@/lib/totp';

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

interface StoredUser extends User {
  password: string;
  twoFactorAuth?: TwoFactorAuth;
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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const testUserId = 'user_test123';
        const testUserKey = `user_${testUserId}`;
        
        if (!localStorage.getItem(testUserKey)) {
          const testUser: StoredUser = {
            id: testUserId,
            email: 'test@mailforge.app',
            password: '123',
            name: 'Test User',
            createdAt: new Date().toISOString(),
          };
          localStorage.setItem(testUserKey, JSON.stringify(testUser));
        }

        const currentUserId = localStorage.getItem('current_user_id');
        if (currentUserId) {
          const storedUser = localStorage.getItem(`user_${currentUserId}`);
          if (storedUser) {
            try {
              const userData: StoredUser = JSON.parse(storedUser);
              setUser({
                id: userData.id,
                email: userData.email,
                name: userData.name,
                createdAt: userData.createdAt,
              });
            } catch (error) {
              console.error('Failed to parse user data:', error);
              localStorage.removeItem('current_user_id');
            }
          }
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
    try {
      return await new Promise<{ requiresTwoFactor: boolean }>((resolve, reject) => {
        setTimeout(() => {
          try {
            const allUsers = Object.keys(localStorage)
              .filter(key => key.startsWith('user_'))
              .map(key => {
                try {
                  const item = localStorage.getItem(key);
                  return item ? JSON.parse(item) : null;
                } catch {
                  return null;
                }
              })
              .filter(Boolean) as StoredUser[];

            const foundUser = allUsers.find(u => u.email === email && u.password === password);

            if (!foundUser) {
              reject(new Error('Invalid email or password'));
              return;
            }

            if (foundUser.twoFactorAuth?.enabled) {
              if (!twoFactorCode) {
                resolve({ requiresTwoFactor: true });
                return;
              }

              const isBackupCode = foundUser.twoFactorAuth.backupCodes?.includes(twoFactorCode);
              const isUsedBackupCode = foundUser.twoFactorAuth.usedBackupCodes?.includes(twoFactorCode);

              if (isBackupCode && !isUsedBackupCode) {
                const updatedUser = {
                  ...foundUser,
                  twoFactorAuth: {
                    ...foundUser.twoFactorAuth,
                    usedBackupCodes: [
                      ...(foundUser.twoFactorAuth.usedBackupCodes || []),
                      twoFactorCode
                    ]
                  }
                };
                localStorage.setItem(`user_${foundUser.id}`, JSON.stringify(updatedUser));
              } else {
                verifyTOTP(foundUser.twoFactorAuth.secret!, twoFactorCode).then(isValid => {
                  if (!isValid) {
                    reject(new Error('Invalid two-factor authentication code'));
                    return;
                  }

                  const userData: User = {
                    id: foundUser.id,
                    email: foundUser.email,
                    name: foundUser.name,
                    createdAt: foundUser.createdAt,
                  };
                  setUser(userData);
                  localStorage.setItem('current_user_id', foundUser.id);
                  resolve({ requiresTwoFactor: false });
                }).catch(() => {
                  reject(new Error('Invalid two-factor authentication code'));
                });
                return;
              }
            }

            const userData: User = {
              id: foundUser.id,
              email: foundUser.email,
              name: foundUser.name,
              createdAt: foundUser.createdAt,
            };
            setUser(userData);
            localStorage.setItem('current_user_id', foundUser.id);
            resolve({ requiresTwoFactor: false });
          } catch (error) {
            reject(error instanceof Error ? error : new Error('Login failed'));
          }
        }, 300);
      });
    } catch (error) {
      throw error instanceof Error ? error : new Error('Login failed');
    }
  };

  const register = async (email: string, password: string, name?: string) => {
    try {
      await new Promise<void>((resolve, reject) => {
        setTimeout(() => {
          try {
            const allUsers = Object.keys(localStorage)
              .filter(key => key.startsWith('user_'))
              .map(key => {
                try {
                  const item = localStorage.getItem(key);
                  return item ? JSON.parse(item) : null;
                } catch {
                  return null;
                }
              })
              .filter(Boolean) as StoredUser[];

            const existingUser = allUsers.find(u => u.email === email);
            if (existingUser) {
              reject(new Error('Email already registered'));
              return;
            }

            const newUser: StoredUser = {
              id: `user_${Date.now()}`,
              email,
              password,
              name,
              createdAt: new Date().toISOString(),
            };

            localStorage.setItem(`user_${newUser.id}`, JSON.stringify(newUser));
            localStorage.setItem('current_user_id', newUser.id);

            setUser({
              id: newUser.id,
              email: newUser.email,
              name: newUser.name,
              createdAt: newUser.createdAt,
            });

            resolve();
          } catch (error) {
            reject(error instanceof Error ? error : new Error('Registration failed'));
          }
        }, 300);
      });
    } catch (error) {
      throw error instanceof Error ? error : new Error('Registration failed');
    }
  };

  const logout = async () => {
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        setUser(null);
        localStorage.removeItem('current_user_id');
        resolve();
      }, 200);
    });
  };

  const enable2FA = async (secret: string, backupCodes: string[]) => {
    if (!user) throw new Error('Not authenticated');

    const userKey = `user_${user.id}`;
    const storedUser = localStorage.getItem(userKey);
    if (!storedUser) throw new Error('User not found');

    const userData: StoredUser = JSON.parse(storedUser);
    const updatedUser: StoredUser = {
      ...userData,
      twoFactorAuth: {
        enabled: true,
        secret,
        backupCodes,
        usedBackupCodes: [],
        enabledAt: new Date().toISOString(),
      },
    };

    localStorage.setItem(userKey, JSON.stringify(updatedUser));
  };

  const disable2FA = async (code: string) => {
    if (!user) throw new Error('Not authenticated');

    const userKey = `user_${user.id}`;
    const storedUser = localStorage.getItem(userKey);
    if (!storedUser) throw new Error('User not found');

    const userData: StoredUser = JSON.parse(storedUser);
    
    if (!userData.twoFactorAuth?.enabled) {
      throw new Error('2FA is not enabled');
    }

    const isBackupCode = userData.twoFactorAuth.backupCodes?.includes(code);
    const isUsedBackupCode = userData.twoFactorAuth.usedBackupCodes?.includes(code);

    if (isBackupCode && isUsedBackupCode) {
      throw new Error('This backup code has already been used');
    }

    let isValid = false;
    if (isBackupCode && !isUsedBackupCode) {
      isValid = true;
    } else {
      isValid = await verifyTOTP(userData.twoFactorAuth.secret!, code);
    }

    if (!isValid) {
      throw new Error('Invalid authentication code');
    }

    const updatedUser: StoredUser = {
      ...userData,
      twoFactorAuth: {
        enabled: false,
      },
    };

    localStorage.setItem(userKey, JSON.stringify(updatedUser));
  };

  const get2FAStatus = async (): Promise<TwoFactorAuth | null> => {
    if (!user) return null;

    const userKey = `user_${user.id}`;
    const storedUser = localStorage.getItem(userKey);
    if (!storedUser) return null;

    const userData: StoredUser = JSON.parse(storedUser);
    return userData.twoFactorAuth || null;
  };

  const verify2FACode = async (code: string): Promise<boolean> => {
    if (!user) return false;

    const userKey = `user_${user.id}`;
    const storedUser = localStorage.getItem(userKey);
    if (!storedUser) return false;

    const userData: StoredUser = JSON.parse(storedUser);
    
    if (!userData.twoFactorAuth?.enabled || !userData.twoFactorAuth.secret) {
      return false;
    }

    return verifyTOTP(userData.twoFactorAuth.secret, code);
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
