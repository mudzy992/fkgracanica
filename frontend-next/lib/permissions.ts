export function hasPermission(permissions: readonly string[] | undefined, key: string): boolean {
  return permissions?.includes(key) ?? false;
}

export function hasAnyPermission(
  permissions: readonly string[] | undefined,
  keys: readonly string[],
): boolean {
  if (!permissions) return false;
  return keys.some((k) => permissions.includes(k));
}
