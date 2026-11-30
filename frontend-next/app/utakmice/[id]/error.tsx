"use client";

import { RouteErrorFallback } from "@/components/public/RouteErrorFallback";

export default function SegmentError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <RouteErrorFallback
      reset={reset}
      backHref="/liga"
      backLabelBs="Liga i utakmice"
      backLabelEn="League & matches"
    />
  );
}
