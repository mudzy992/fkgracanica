import { NextResponse } from 'next/server';
import { dynamicPublicOptionalData as publicOptionalData } from '@/lib/public-data';

export const dynamic = 'force-dynamic';

export async function GET() {
  const release = await publicOptionalData('/public/app-releases/android/latest', '/public/app-releases/android/latest',
    (value): value is { version: string } => !!value && typeof value === 'object' && 'version' in value && typeof value.version === 'string');
  // An unpublished release is a normal absence, not a browser console error.
  return NextResponse.json(release, { headers: { 'Cache-Control': 'no-store' } });
}
