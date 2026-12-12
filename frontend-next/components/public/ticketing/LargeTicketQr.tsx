'use client';
import { useEffect, useState } from 'react';
import { qrDataUrl } from '@/lib/pass-qr';

export function LargeTicketQr({ value, alt, size = 280 }: { value: string; alt: string; size?: number; className?: string }) {
  const [image, setImage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    void qrDataUrl(value, size).then((data) => { if (active) setImage(data); }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [value, size]);
  if (failed) return <p className="text-sm text-text-muted">QR kod nije dostupan</p>;
  if (!image) return <div className="h-64 w-64 max-w-full animate-pulse rounded-xl bg-[var(--border-subtle)]" />;
  return <img src={image} alt={alt} width={size} height={size} className="max-w-full rounded-xl" />;
}
