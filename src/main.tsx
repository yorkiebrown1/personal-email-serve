import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from 'react-error-boundary';
import '@github/spark/spark';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { AuthenticatedApp } from './AuthenticatedApp.tsx';
import { AuthProvider } from './contexts/AuthContext.tsx';
import { ErrorFallback } from './ErrorFallback.tsx';

import './main.css';
import './styles/theme.css';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000, // 30 seconds
      retry: 1,
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary FallbackComponent={ErrorFallback}>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AuthenticatedApp />
      </AuthProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);
