'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../lib/auth';
import { resolveAdminRoleProfile } from '../../lib/rbac';
import { roleLanding } from '../../lib/role-home';
import { AdminDashboard } from '../../components/admin/dashboards/AdminDashboard';
import { Skeleton } from '../../components/ui/skeleton';

function RoleLandingRedirect({ destination }: { destination: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(destination);
  }, [destination, router]);
  return (
    <div aria-busy="true" className="space-y-4">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function DashboardPage() {
  const { user, isLoading } = useAuth();
  if (isLoading || !user) return <Skeleton className="h-64 w-full" />;

  const permissions = user.permissions ?? [];
  const profile = resolveAdminRoleProfile(permissions);

  if (profile === 'Administrator') {
    return <AdminDashboard email={user.email} permissions={permissions} />;
  }

  // Moderator, Writer, Komentator, Redar: temporary clean delegation until their dedicated F4-2..F4-5 segments land.
  if (permissions.includes('dashboard.read')) {
    return <AdminDashboard email={user.email} permissions={permissions} />;
  }

  return <RoleLandingRedirect destination={roleLanding(permissions)} />;
}
