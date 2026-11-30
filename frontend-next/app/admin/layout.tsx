'use client';

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { AuthProvider } from '../../lib/auth';
import { emitAuthStatus } from '../../lib/auth-sync';
import { extractHttpStatusFromError } from '../../lib/rbac';
import { AdminLayout } from '../../components/admin/AdminLayout';

function forwardAuthFailure(error: unknown) {
  const status = extractHttpStatusFromError(error);
  if (status === 401 || status === 403) {
    emitAuthStatus(status);
  }
}

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({ onError: forwardAuthFailure }),
        mutationCache: new MutationCache({ onError: forwardAuthFailure }),
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
        },
      }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AdminLayout>{children}</AdminLayout>
      </AuthProvider>
    </QueryClientProvider>
  );
}
