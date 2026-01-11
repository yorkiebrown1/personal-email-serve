import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: string;
  email: string;
  name?: string;
  createdAt: string;
}

interface StoredUser extends User {
  password: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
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

  const login = async (email: string, password: string) => {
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

            const foundUser = allUsers.find(u => u.email === email && u.password === password);

            if (foundUser) {
              const userData: User = {
                id: foundUser.id,
                email: foundUser.email,
                name: foundUser.name,
                createdAt: foundUser.createdAt,
              };
              setUser(userData);
              localStorage.setItem('current_user_id', foundUser.id);
              resolve();
            } else {
              reject(new Error('Invalid email or password'));
            }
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

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: !!user,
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
