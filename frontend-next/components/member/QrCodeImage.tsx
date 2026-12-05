'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function QrCodeImage({
  value,
  label,
  size = 148,
}: {
  value: string;
  label: string;
  size?: number;
}) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    QRCode.toDataURL(value, { width: size, margin: 1, errorCorrectionLevel: 'M' })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) {
          setDataUrl(null);
          setFailed(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [size, value]);

  if (failed) {
    return (
      <div className="rounded-xl border border-[var(--border-subtle)] bg-surface-deep p-3 text-center text-xs text-text-muted">
        QR prikaz trenutno nije dostupan.
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="animate-pulse rounded-xl bg-surface-deep"
        role="status"
        aria-label="Generisanje QR koda"
      />
    );
  }

  return (
    <img
      src={dataUrl}
      alt={label}
      width={size}
      height={size}
      className="rounded-xl border border-white/20 bg-white p-1.5 shadow-sm"
    />
  );
}
