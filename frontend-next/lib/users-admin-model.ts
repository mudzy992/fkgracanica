export type UserAdminTab = 'users' | 'roles';
export const SYSTEM_ROLE_NAMES = new Set(['Administrator', 'Moderator', 'Writer', 'Komentator', 'Redar', 'Član']);

export function visibleUserAdminTabs(permissions: string[] | undefined): UserAdminTab[] {
  const tabs: UserAdminTab[] = [];
  if (permissions?.includes('users.read')) tabs.push('users');
  if (permissions?.includes('rbac.read')) tabs.push('roles');
  return tabs;
}

export function userAdminTabFor(permissions: string[] | undefined, requested: string | null): UserAdminTab | null {
  const tabs = visibleUserAdminTabs(permissions);
  if (requested === 'roles' && tabs.includes('roles')) return 'roles';
  if (requested === 'users' && tabs.includes('users')) return 'users';
  return tabs[0] ?? null;
}
