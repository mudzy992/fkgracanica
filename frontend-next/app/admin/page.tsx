'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../lib/auth';
import { resolveAdminRoleProfile } from '../../lib/rbac';
import { roleLanding } from '../../lib/role-home';
import { AdminDashboard } from '../../components/admin/dashboards/AdminDashboard';
import { CommentatorDashboard } from '../../components/admin/dashboards/CommentatorDashboard';
import { ModeratorDashboard } from '../../components/admin/dashboards/ModeratorDashboard';
import { WriterDashboard } from '../../components/admin/dashboards/WriterDashboard';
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

  if (profile === 'Moderator') {
    return <ModeratorDashboard email={user.email} permissions={permissions} />;
  }

  if (profile === 'Writer') {
    return <WriterDashboard userId={user.id} email={user.email} permissions={permissions} />;
  }

  if (profile === 'Komentator') {
    return <CommentatorDashboard email={user.email} permissions={permissions} />;
  }

  return <RoleLandingRedirect destination={roleLanding(permissions)} />;
}
