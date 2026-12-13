'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
export function DownloadQr() {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(`${window.location.origin}/api/backend/public/app-releases/android/latest/download`, { width: 180, margin: 1 }).then(value => { if (active) setUrl(value); }).catch(() => { if (active) setUrl(null); });
    return () => { active = false; };
  }, []);
  return url ? <img loading="lazy" decoding="async" src={url} alt="" width={180} height={180} className="rounded-lg border border-border/40 bg-white p-2" /> : null;
}
