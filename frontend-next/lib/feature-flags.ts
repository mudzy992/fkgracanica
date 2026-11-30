export const PREMIUM_FEATURE_FLAG_ENV = 'FEATURE_PREMIUM_MODULES';
export const PUBLIC_PREMIUM_FEATURE_FLAG_ENV = 'NEXT_PUBLIC_FEATURE_PREMIUM_MODULES';

/**
 * Q1 migration decision: hide /premium/*, /admin/shop, and dead /admin/loyalty
 * behind an explicit feature flag (default OFF during migration).
 */
export function isPremiumModulesEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  const raw = env[PREMIUM_FEATURE_FLAG_ENV] ?? env[PUBLIC_PREMIUM_FEATURE_FLAG_ENV] ?? '';
  const normalized = raw.trim().toLowerCase();
  return normalized === 'true' || normalized === '1';
}

export function isPremiumFeaturePath(pathname: string): boolean {
  return (
    pathname === '/premium' ||
    pathname.startsWith('/premium/') ||
    pathname === '/admin/shop' ||
    pathname.startsWith('/admin/shop/') ||
    pathname === '/admin/loyalty' ||
    pathname.startsWith('/admin/loyalty/')
  );
}
