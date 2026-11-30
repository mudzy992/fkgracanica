'use client';

import { useState, type FormEvent } from 'react';
import type React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { getAuthHeader } from '../../../lib/api';
import { getApiUrl } from '../../../lib/media';

export type UserRole = { role: { id: string; name: string } };
export type AdminUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  isActive: boolean;
  roles?: UserRole[];
  createdAt?: string;
};
export type AdminRole = {
  id: string;
  name: string;
  description?: string | null;
  permissions?: { permission: { key: string } }[];
  _count?: { users: number };
};
export type Permission = { id: string; key: string; description?: string | null };
export type UserPage = {
  data: AdminUser[];
  meta: { total: number; page: number; limit: number; totalPages: number };
};
export const USERS_KEY = ['admin', 'users'] as const;
export const ROLES_KEY = ['admin', 'roles'] as const;
export const PERMISSIONS_KEY = ['admin', 'permissions'] as const;
export const ROLE_OPTIONS_KEY = ['admin', 'user-role-options'] as const;

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...getAuthHeader(),
      ...(init?.headers as Record<string, string> | undefined),
    },
    cache: 'no-store',
  });
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(text || `Greška ${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="users-modal-title"
        className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-background p-5 shadow-2xl"
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 id="users-modal-title" className="font-display text-xl font-semibold">
            {title}
          </h2>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Zatvori
          </Button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function UserEditor({
  user,
  roles,
  canCreate,
  canUpdate,
  onClose,
}: {
  user: AdminUser | null;
  roles: { id: string; name: string }[];
  canCreate: boolean;
  canUpdate: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState(user?.email ?? '');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [isActive, setIsActive] = useState(user?.isActive ?? true);
  const [roleIds, setRoleIds] = useState<string[]>(user?.roles?.map(({ role }) => role.id) ?? []);
  const mutation = useMutation({
    mutationFn: () =>
      user
        ? request<AdminUser>(`/users/${user.id}`, {
            method: 'PATCH',
            body: JSON.stringify({
              email,
              firstName,
              lastName,
              isActive,
              roleIds,
              ...(password ? { password } : {}),
            }),
          })
        : request<AdminUser>('/users', {
            method: 'POST',
            body: JSON.stringify({ email, password, firstName, lastName, roleIds }),
          }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: USERS_KEY });
      onClose();
    },
  });
  const permitted = user ? canUpdate : canCreate;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    mutation.mutate();
  };
  return (
    <Modal title={user ? 'Uredi korisnika' : 'Novi korisnik'} onClose={onClose}>
      <form className="space-y-4" onSubmit={submit}>
        <label className="block text-sm">
          Email
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
          />
        </label>
        <label className="block text-sm">
          {user ? 'Nova lozinka (opcionalno)' : 'Lozinka'}
          <input
            required={!user}
            minLength={8}
            type="password"
            autoComplete={user ? 'new-password' : 'new-password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
          />
          {!user ? (
            <span className="mt-1 block text-xs text-text-muted">Najmanje 8 znakova.</span>
          ) : null}
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">
            Ime
            <input
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            />
          </label>
          <label className="text-sm">
            Prezime
            <input
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            />
          </label>
        </div>
        {user ? (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            Aktivan račun
          </label>
        ) : null}
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Uloge</legend>
          <div className="flex flex-wrap gap-2">
            {roles.map((role) => (
              <label
                key={role.id}
                className={`cursor-pointer rounded-lg border px-3 py-2 text-sm ${roleIds.includes(role.id) ? 'border-primary bg-primary/10' : 'border-[var(--border-subtle)]'}`}
              >
                <input
                  type="checkbox"
                  className="mr-2 accent-[var(--primary)]"
                  checked={roleIds.includes(role.id)}
                  onChange={() =>
                    setRoleIds((current) =>
                      current.includes(role.id)
                        ? current.filter((id) => id !== role.id)
                        : [...current, role.id],
                    )
                  }
                />
                {role.name}
              </label>
            ))}
          </div>
          {!roles.length ? (
            <p className="text-xs text-text-muted">Lista uloga nije dostupna.</p>
          ) : null}
        </fieldset>
        {mutation.error ? (
          <p role="alert" className="text-sm text-danger">
            Spremanje nije uspjelo: {mutation.error.message}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Odustani
          </Button>
          <Button
            type="submit"
            disabled={
              !permitted || mutation.isPending || !email.trim() || (!user && password.length < 8)
            }
          >
            {mutation.isPending ? 'Spremanje…' : user ? 'Sačuvaj izmjene' : 'Kreiraj korisnika'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function RoleEditor({
  role,
  permissions,
  onClose,
}: {
  role: AdminRole;
  permissions: Permission[];
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState(
    () => role.permissions?.map(({ permission }) => permission.key) ?? [],
  );
  const mutation = useMutation({
    mutationFn: () =>
      request(`/rbac/roles/${role.id}/permissions`, {
        method: 'PATCH',
        body: JSON.stringify({ permissionKeys: selected }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ROLES_KEY });
      onClose();
    },
  });
  return (
    <Modal title={`Dozvole: ${role.name}`} onClose={onClose}>
      <p className="mb-4 text-sm text-text-muted">
        Odaberite koje funkcije ova uloga može koristiti. Promjena dozvola utiče na sve korisnike s
        ovom ulogom.
      </p>
      <div className="max-h-[55dvh] space-y-2 overflow-y-auto">
        {permissions.map((permission) => (
          <label
            key={permission.key}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] p-3"
          >
            <span>
              <span className="block text-sm font-medium">
                {permission.description || permission.key}
              </span>
              <span className="mt-0.5 block font-mono text-xs text-text-muted">
                {permission.key}
              </span>
            </span>
            <input
              type="checkbox"
              aria-label={permission.key}
              checked={selected.includes(permission.key)}
              onChange={() =>
                setSelected((current) =>
                  current.includes(permission.key)
                    ? current.filter((key) => key !== permission.key)
                    : [...current, permission.key],
                )
              }
              className="h-4 w-4 accent-[var(--primary)]"
            />
          </label>
        ))}
      </div>
      {mutation.error ? (
        <p role="alert" className="mt-3 text-sm text-danger">
          Spremanje dozvola nije uspjelo: {mutation.error.message}
        </p>
      ) : null}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Odustani
        </Button>
        <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
          {mutation.isPending ? 'Spremanje…' : 'Sačuvaj dozvole'}
        </Button>
      </div>
    </Modal>
  );
}
