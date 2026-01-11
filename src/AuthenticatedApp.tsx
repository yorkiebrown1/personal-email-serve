import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { PasswordResetPage } from '@/pages/PasswordResetPage';
import App from './App';

type AuthView = 'login' | 'register' | 'reset';

export function AuthenticatedApp() {
  const { isAuthenticated, loading } = useAuth();
  const [view, setView] = useState<AuthView>('login');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    switch (view) {
      case 'register':
        return <RegisterPage onSwitchToLogin={() => setView('login')} />;
      case 'reset':
        return <PasswordResetPage onSwitchToLogin={() => setView('login')} />;
      default:
        return (
          <LoginPage
            onSwitchToRegister={() => setView('register')}
            onSwitchToReset={() => setView('reset')}
          />
        );
    }
  }

  return <App />;
}
