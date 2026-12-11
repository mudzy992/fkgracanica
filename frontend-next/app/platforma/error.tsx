'use client';

import { RouteErrorFallback } from '@/components/public/RouteErrorFallback';

export default function ShowcaseError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main><RouteErrorFallback reset={reset} /></main>;
}
