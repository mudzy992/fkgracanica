'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function QrCodeImage({
  value,
  alt,
  size = 160,
  className = '',
}: {
  value: string;
  alt: string;
  size?: number;
  className?: string;
}) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!value) {
      setDataUrl(null);
      return () => {
        active = false;
      };
    }
    QRCode.toDataURL(value, { width: size, margin: 1, errorCorrectionLevel: 'M' })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [size, value]);

  if (!dataUrl) {
    return (
      <div
        aria-label={alt}
        style={{ width: size, height: size }}
        className={`grid place-items-center rounded-xl border border-border bg-white/95 font-mono text-[10px] text-slate-700 ${className}`}
      >
        QR
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={alt}
      width={size}
      height={size}
      className={`rounded-xl border border-border bg-white p-1.5 ${className}`}
    />
  );
}
