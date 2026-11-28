'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { getAuthHeader } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { getApiUrl } from '../../../lib/media';
import { hasPermission } from '../../../lib/permissions';
import { SYSTEM_ROLE_NAMES, userAdminTabFor, visibleUserAdminTabs, type UserAdminTab } from '../../../lib/users-admin-model';

type UserRole = { role: { id: string; name: string } };
type AdminUser = { id: string; email: string; firstName: string | null; lastName: string | null; isActive: boolean; roles?: UserRole[]; createdAt?: string };
type AdminRole = { id: string; name: string; description?: string | null; permissions?: { permission: { key: string } }[]; _count?: { users: number } };
type Permission = { id: string; key: string; description?: string | null };
type UserPage = { data: AdminUser[]; meta: { total: number; page: number; limit: number; totalPages: number } };
const USERS_KEY = ['admin', 'users'] as const;
const ROLES_KEY = ['admin', 'roles'] as const;
const PERMISSIONS_KEY = ['admin', 'permissions'] as const;
const ROLE_OPTIONS_KEY = ['admin', 'user-role-options'] as const;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...getAuthHeader(), ...(init?.headers as Record<string, string> | undefined) },
    cache: 'no-store',
  });
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(text || `Greška ${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
    <section role="dialog" aria-modal="true" aria-labelledby="users-modal-title" className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-background p-5 shadow-2xl">
      <div className="mb-5 flex items-center justify-between gap-3"><h2 id="users-modal-title" className="font-display text-xl font-semibold">{title}</h2><Button type="button" variant="ghost" size="sm" onClick={onClose}>Zatvori</Button></div>
      {children}
    </section>
  </div>;
}

function UserEditor({ user, roles, canCreate, canUpdate, onClose }: { user: AdminUser | null; roles: { id: string; name: string }[]; canCreate: boolean; canUpdate: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState(user?.email ?? '');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [isActive, setIsActive] = useState(user?.isActive ?? true);
  const [roleIds, setRoleIds] = useState<string[]>(user?.roles?.map(({ role }) => role.id) ?? []);
  const mutation = useMutation({
    mutationFn: () => user
      ? request<AdminUser>(`/users/${user.id}`, { method: 'PATCH', body: JSON.stringify({ email, firstName, lastName, isActive, roleIds, ...(password ? { password } : {}) }) })
      : request<AdminUser>('/users', { method: 'POST', body: JSON.stringify({ email, password, firstName, lastName, roleIds }) }),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: USERS_KEY }); onClose(); },
  });
  const permitted = user ? canUpdate : canCreate;
  const submit = (event: FormEvent) => { event.preventDefault(); mutation.mutate(); };
  return <Modal title={user ? 'Uredi korisnika' : 'Novi korisnik'} onClose={onClose}>
    <form className="space-y-4" onSubmit={submit}>
      <label className="block text-sm">Email<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3" /></label>
      <label className="block text-sm">{user ? 'Nova lozinka (opcionalno)' : 'Lozinka'}<input required={!user} minLength={8} type="password" autoComplete={user ? 'new-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3" />{!user ? <span className="mt-1 block text-xs text-text-muted">Najmanje 8 znakova.</span> : null}</label>
      <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">Ime<input value={firstName} onChange={(event) => setFirstName(event.target.value)} className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3" /></label><label className="text-sm">Prezime<input value={lastName} onChange={(event) => setLastName(event.target.value)} className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3" /></label></div>
      {user ? <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />Aktivan račun</label> : null}
      <fieldset><legend className="mb-2 text-sm font-medium">Uloge</legend><div className="flex flex-wrap gap-2">{roles.map((role) => <label key={role.id} className={`cursor-pointer rounded-lg border px-3 py-2 text-sm ${roleIds.includes(role.id) ? 'border-primary bg-primary/10' : 'border-[var(--border-subtle)]'}`}><input type="checkbox" className="mr-2 accent-[var(--primary)]" checked={roleIds.includes(role.id)} onChange={() => setRoleIds((current) => current.includes(role.id) ? current.filter((id) => id !== role.id) : [...current, role.id])} />{role.name}</label>)}</div>{!roles.length ? <p className="text-xs text-text-muted">Lista uloga nije dostupna.</p> : null}</fieldset>
      {mutation.error ? <p role="alert" className="text-sm text-danger">Spremanje nije uspjelo: {mutation.error.message}</p> : null}
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Odustani</Button><Button type="submit" disabled={!permitted || mutation.isPending || !email.trim() || (!user && password.length < 8)}>{mutation.isPending ? 'Spremanje…' : user ? 'Sačuvaj izmjene' : 'Kreiraj korisnika'}</Button></div>
    </form>
  </Modal>;
}

function RoleEditor({ role, permissions, onClose }: { role: AdminRole; permissions: Permission[]; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState(() => role.permissions?.map(({ permission }) => permission.key) ?? []);
  const mutation = useMutation({
    mutationFn: () => request(`/rbac/roles/${role.id}/permissions`, { method: 'PATCH', body: JSON.stringify({ permissionKeys: selected }) }),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ROLES_KEY }); onClose(); },
  });
  return <Modal title={`Dozvole: ${role.name}`} onClose={onClose}>
    <p className="mb-4 text-sm text-text-muted">Odaberite koje funkcije ova uloga može koristiti. Promjena dozvola utiče na sve korisnike s ovom ulogom.</p>
    <div className="max-h-[55dvh] space-y-2 overflow-y-auto">{permissions.map((permission) => <label key={permission.key} className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] p-3"><span><span className="block text-sm font-medium">{permission.description || permission.key}</span><span className="mt-0.5 block font-mono text-xs text-text-muted">{permission.key}</span></span><input type="checkbox" aria-label={permission.key} checked={selected.includes(permission.key)} onChange={() => setSelected((current) => current.includes(permission.key) ? current.filter((key) => key !== permission.key) : [...current, permission.key])} className="h-4 w-4 accent-[var(--primary)]" /></label>)}</div>
    {mutation.error ? <p role="alert" className="mt-3 text-sm text-danger">Spremanje dozvola nije uspjelo: {mutation.error.message}</p> : null}
    <div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={onClose}>Odustani</Button><Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>{mutation.isPending ? 'Spremanje…' : 'Sačuvaj dozvole'}</Button></div>
  </Modal>;
}

export default function UsersRolesAdminPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const permissions = user?.permissions ?? [];
  const tabs = visibleUserAdminTabs(permissions);
  const canUsers = hasPermission(permissions, 'users.read');
  const canRoles = hasPermission(permissions, 'rbac.read');
  const canCreateUser = hasPermission(permissions, 'users.create');
  const canUpdateUser = hasPermission(permissions, 'users.update');
  const canDeleteUser = hasPermission(permissions, 'users.delete');
  const canUpdateRole = hasPermission(permissions, 'rbac.update');
  const [tab, setTab] = useState<UserAdminTab>('users');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editorUser, setEditorUser] = useState<AdminUser | null | undefined>(undefined);
  const [editorRole, setEditorRole] = useState<AdminRole | null>(null);
  const [newRoleOpen, setNewRoleOpen] = useState(false);
  const [roleName, setRoleName] = useState('');
  const [roleDescription, setRoleDescription] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => { const timer = window.setTimeout(() => { setDebouncedSearch(search.trim()); setPage(1); }, 250); return () => window.clearTimeout(timer); }, [search]);
  useEffect(() => {
    const chosen = userAdminTabFor(permissions, new URLSearchParams(window.location.search).get('tab'));
    if (chosen && chosen !== tab) setTab(chosen);
    else if (chosen && new URLSearchParams(window.location.search).get('tab') !== chosen) window.history.replaceState(null, '', `${window.location.pathname}?tab=${chosen}`);
  }, [permissions, tab]);
  useEffect(() => { if (tabs.length === 1 && tabs[0] !== tab) setTab(tabs[0]); }, [tab, tabs]);

  const userParams = new URLSearchParams({ page: String(page), limit: '20' });
  if (debouncedSearch) userParams.set('search', debouncedSearch);
  const usersQuery = useQuery({ queryKey: [...USERS_KEY, page, debouncedSearch], enabled: canUsers && tab === 'users', queryFn: () => request<UserPage>(`/users?${userParams}`) });
  const rolesQuery = useQuery({ queryKey: ROLES_KEY, enabled: canRoles && tab === 'roles', queryFn: () => request<AdminRole[]>('/rbac/roles') });
  const permissionsQuery = useQuery({ queryKey: PERMISSIONS_KEY, enabled: canRoles && tab === 'roles', queryFn: () => request<Permission[]>('/rbac/permissions') });
  const roleOptionsQuery = useQuery({ queryKey: ROLE_OPTIONS_KEY, enabled: canUsers && editorUser !== undefined, queryFn: () => request<{ id: string; name: string }[]>('/users/role-options') });
  const deleteUser = useMutation({ mutationFn: (id: string) => request(`/users/${id}`, { method: 'DELETE' }), onSuccess: async () => { setActionError(''); await queryClient.invalidateQueries({ queryKey: USERS_KEY }); }, onError: (error) => setActionError(error.message) });
  const createRole = useMutation({ mutationFn: () => request<AdminRole>('/rbac/roles', { method: 'POST', body: JSON.stringify({ name: roleName.trim(), description: roleDescription.trim() || undefined }) }), onSuccess: async () => { setNewRoleOpen(false); setRoleName(''); setRoleDescription(''); await queryClient.invalidateQueries({ queryKey: ROLES_KEY }); }, onError: (error) => setActionError(error.message) });
  const deleteRole = useMutation({ mutationFn: (id: string) => request(`/rbac/roles/${id}`, { method: 'DELETE' }), onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ROLES_KEY }); }, onError: (error) => setActionError(error.message) });
  const roles = rolesQuery.data ?? [];
  const roleOptions = roleOptionsQuery.data ?? [];
  const permissionsList = permissionsQuery.data ?? [];
  const rows = usersQuery.data?.data ?? [];
  const meta = usersQuery.data?.meta;

  const changeTab = (next: UserAdminTab) => { setTab(next); setActionError(''); window.history.replaceState(null, '', `${window.location.pathname}?tab=${next}`); };
  const deleteUserClick = async (target: AdminUser) => {
    if (!window.confirm(`Obrisati korisnika ${target.email}? Ova radnja je soft-delete.`)) return;
    setActionError(''); deleteUser.mutate(target.id);
  };
  const deleteRoleClick = (target: AdminRole) => {
    if (!window.confirm(`Obrisati ulogu „${target.name}”?`)) return;
    setActionError('');
    deleteRole.mutate(target.id);
  };

  if (!tabs.length) return <div className="mx-auto max-w-4xl"><Card className="p-8 text-center"><h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1><p className="mt-2 text-sm text-text-muted">Za korisnike je potrebna users.read, a za uloge rbac.read.</p></Card></div>;
  const activeTab = tabs.includes(tab) ? tab : tabs[0];

  return <div className="mx-auto max-w-6xl space-y-6">
    <header className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="font-display text-2xl font-bold">Korisnici i uloge</h1><p className="mt-1 text-sm text-text-muted">Upravljanje računima, članstvom u ulogama i RBAC dozvolama.</p></div>
      <div role="tablist" aria-label="Administracija korisnika i uloga" className="flex flex-wrap gap-2">{tabs.map((item) => <Button key={item} role="tab" aria-selected={activeTab === item} size="sm" variant={activeTab === item ? 'default' : 'outline'} onClick={() => changeTab(item)}>{item === 'users' ? 'Korisnici' : 'Uloge'}</Button>)}</div>
    </header>
    {actionError ? <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{actionError}</p> : null}

    {activeTab === 'users' ? <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] p-4"><label className="min-w-[220px] flex-1 text-sm">Pretraži korisnike<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Email, ime ili prezime…" className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 text-sm" /></label><div className="flex items-center gap-2">{usersQuery.dataUpdatedAt ? <span className="hidden text-xs text-text-muted sm:inline">Ažurirano {new Date(usersQuery.dataUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span> : null}<Button size="sm" variant="outline" onClick={() => void usersQuery.refetch()} disabled={usersQuery.isFetching}>{usersQuery.isFetching ? 'Učitavanje…' : 'Osvježi'}</Button>{canCreateUser ? <Button size="sm" onClick={() => setEditorUser(null)}>Novi korisnik</Button> : null}</div></div>
      {usersQuery.isLoading ? <div aria-busy="true" className="space-y-3 p-5"><div className="h-10 animate-pulse rounded-lg bg-surface-deep"/><div className="h-10 animate-pulse rounded-lg bg-surface-deep"/><div className="h-10 animate-pulse rounded-lg bg-surface-deep"/></div> : usersQuery.isError ? <div className="p-8 text-center"><p role="alert" className="text-sm text-danger">Učitavanje korisnika nije uspjelo.</p><Button className="mt-3" variant="outline" size="sm" onClick={() => void usersQuery.refetch()}>Pokušaj ponovo</Button></div> : <>
        <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-surface/50 text-xs text-text-muted"><tr><th className="px-4 py-3 font-medium">Email</th><th className="px-4 py-3 font-medium">Ime</th><th className="px-4 py-3 font-medium">Uloge</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 text-right font-medium">Akcije</th></tr></thead><tbody className="divide-y divide-[var(--border-subtle)]">{rows.map((row) => <tr key={row.id}><td className="px-4 py-3 font-medium">{row.email}</td><td className="px-4 py-3">{`${row.firstName ?? ''} ${row.lastName ?? ''}`.trim() || '—'}</td><td className="px-4 py-3">{row.roles?.map(({ role }) => role.name).join(', ') || '—'}</td><td className="px-4 py-3"><span className={`inline-flex rounded-full px-2 py-1 text-xs ${row.isActive ? 'bg-green-500/10 text-green-700' : 'bg-surface-deep text-text-muted'}`}>{row.isActive ? 'Aktivan' : 'Neaktivan'}</span></td><td className="px-4 py-3"><div className="flex justify-end gap-2">{canUpdateUser ? <Button size="sm" variant="outline" onClick={() => setEditorUser(row)}>Uredi</Button> : null}{canDeleteUser ? <Button size="sm" variant="ghost" disabled={deleteUser.isPending} onClick={() => void deleteUserClick(row)}>Obriši</Button> : null}</div></td></tr>)}{!rows.length ? <tr><td colSpan={5} className="px-4 py-10 text-center text-text-muted">{debouncedSearch ? 'Nema rezultata za pretragu.' : 'Nema korisnika.'}</td></tr> : null}</tbody></table></div>
        {meta ? <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-4 py-3 text-sm"><span className="text-text-muted">{meta.total} korisnika · stranica {meta.page} od {meta.totalPages}</span><div className="flex gap-2"><Button size="sm" variant="outline" disabled={page <= 1 || usersQuery.isFetching} onClick={() => setPage((current) => current - 1)}>Prethodna</Button><Button size="sm" variant="outline" disabled={page >= meta.totalPages || usersQuery.isFetching} onClick={() => setPage((current) => current + 1)}>Sljedeća</Button></div></div> : null}
      </>}
    </Card> : <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] p-4"><div><h2 className="font-semibold">Uloge i dozvole</h2><p className="mt-1 text-xs text-text-muted">Administrator sistemska uloga ne može se uređivati; ostale sistemske uloge ne mogu se brisati.</p></div><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => void rolesQuery.refetch()} disabled={rolesQuery.isFetching}>{rolesQuery.isFetching ? 'Učitavanje…' : 'Osvježi'}</Button>{canUpdateRole ? <Button size="sm" onClick={() => setNewRoleOpen(true)}>Nova uloga</Button> : null}</div></div>
      {rolesQuery.isLoading ? <div aria-busy="true" className="space-y-3 p-5"><div className="h-12 animate-pulse rounded bg-surface-deep"/><div className="h-12 animate-pulse rounded bg-surface-deep"/></div> : rolesQuery.isError ? <div className="p-8 text-center"><p role="alert" className="text-sm text-danger">Učitavanje uloga nije uspjelo.</p><Button className="mt-3" variant="outline" size="sm" onClick={() => void rolesQuery.refetch()}>Pokušaj ponovo</Button></div> : <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-surface/50 text-xs text-text-muted"><tr><th className="px-4 py-3 font-medium">Naziv uloge</th><th className="px-4 py-3 font-medium">Opis</th><th className="px-4 py-3 font-medium">Korisnici</th><th className="px-4 py-3 font-medium">Dozvole</th><th className="px-4 py-3 text-right font-medium">Akcije</th></tr></thead><tbody className="divide-y divide-[var(--border-subtle)]">{roles.map((role) => <tr key={role.id}><td className="px-4 py-3 font-medium">{role.name}{SYSTEM_ROLE_NAMES.has(role.name) ? <span className="ml-2 rounded-full bg-surface-deep px-2 py-1 text-[10px] text-text-muted">Sistemska</span> : null}</td><td className="px-4 py-3 text-text-muted">{role.description || '—'}</td><td className="px-4 py-3 tabular-nums">{role._count?.users ?? 0}</td><td className="px-4 py-3 tabular-nums">{role.permissions?.length ?? 0}</td><td className="px-4 py-3"><div className="flex justify-end gap-2">{canUpdateRole ? <>{role.name !== 'Administrator' ? <Button size="sm" variant="outline" disabled={permissionsQuery.isLoading || permissionsQuery.isError} onClick={() => setEditorRole(role)}>Dozvole</Button> : <span className="self-center text-xs text-text-muted">Zaključano</span>}{!SYSTEM_ROLE_NAMES.has(role.name) ? <Button size="sm" variant="ghost" disabled={deleteRole.isPending} onClick={() => deleteRoleClick(role)}>Obriši</Button> : null}</> : <span className="text-xs text-text-muted">Samo pregled</span>}</div></td></tr>)}{!roles.length ? <tr><td colSpan={5} className="px-4 py-10 text-center text-text-muted">Nema uloga.</td></tr> : null}</tbody></table></div>}
      {permissionsQuery.isError ? <p role="alert" className="border-t border-[var(--border-subtle)] p-3 text-xs text-danger">Lista dozvola nije dostupna. Pokušajte ponovo učitati.</p> : null}
    </Card>}

    {editorUser !== undefined ? <UserEditor user={editorUser} roles={roleOptions} canCreate={canCreateUser} canUpdate={canUpdateUser} onClose={() => setEditorUser(undefined)} /> : null}
    {editorRole ? <RoleEditor role={editorRole} permissions={permissionsList} onClose={() => setEditorRole(null)} /> : null}
    {newRoleOpen ? <Modal title="Nova uloga" onClose={() => setNewRoleOpen(false)}><form className="space-y-4" onSubmit={(event) => { event.preventDefault(); if (roleName.trim()) createRole.mutate(); }}><label className="block text-sm">Naziv<input required maxLength={80} value={roleName} onChange={(event) => setRoleName(event.target.value)} className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3" /></label><label className="block text-sm">Opis (opcionalno)<textarea rows={3} maxLength={500} value={roleDescription} onChange={(event) => setRoleDescription(event.target.value)} className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2" /></label>{createRole.error ? <p role="alert" className="text-sm text-danger">Uloga nije kreirana: {createRole.error.message}</p> : null}<div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setNewRoleOpen(false)}>Odustani</Button><Button type="submit" disabled={!roleName.trim() || createRole.isPending}>{createRole.isPending ? 'Kreiranje…' : 'Kreiraj ulogu'}</Button></div></form></Modal> : null}
  </div>;
}
