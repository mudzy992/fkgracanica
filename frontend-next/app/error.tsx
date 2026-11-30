'use client';

import { RouteErrorFallback } from '../components/public/RouteErrorFallback';

export default function RootError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <RouteErrorFallback reset={reset} />;
}
