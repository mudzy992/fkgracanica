"use client";

import { RouteErrorFallback } from "@/components/public/RouteErrorFallback";

export default function SegmentError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <RouteErrorFallback
      reset={reset}
      backHref="/tim"
      backLabelBs="Prvi tim"
      backLabelEn="First team"
    />
  );
}
