import { NextResponse } from 'next/server';

export function GET() {
  return NextResponse.json(
    { status: 'ok', service: 'frontend-next' },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
