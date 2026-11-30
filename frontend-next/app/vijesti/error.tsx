"use client";

import { RouteErrorFallback } from "@/components/public/RouteErrorFallback";

export default function SegmentError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <RouteErrorFallback
      reset={reset}
      backHref="/vijesti"
      backLabelBs="Sve vijesti"
      backLabelEn="All news"
    />
  );
}
