"use client";

import { RouteErrorFallback } from "@/components/public/RouteErrorFallback";

export default function SegmentError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <RouteErrorFallback
      reset={reset}
      backHref="/galerija"
      backLabelBs="Galerija"
      backLabelEn="Gallery"
    />
  );
}
