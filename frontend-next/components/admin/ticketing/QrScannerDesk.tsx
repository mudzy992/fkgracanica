'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import jsQR from 'jsqr';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Keyboard,
  ShieldAlert,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { getAuthHeader } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { getApiUrl } from '../../../lib/media';
import { hasPermission } from '../../../lib/permissions';
import {
  checkCameraEnvironment,
  classifyScanOutcome,
  recordScanHistory,
  shouldAcceptCameraQr,
  summarizeScanCounters,
  type ScanClassification,
  type ScanHistoryItem,
  type ScanMode,
} from '../../../lib/ticket-scanner-model';
import { Button } from '../../ui/button';
import { Card } from '../../ui/card';

type BarcodeDetectorLike = {
  detect: (source: HTMLVideoElement | HTMLCanvasElement) => Promise<Array<{ rawValue?: string }>>;
};

export function QrScannerDesk() {
  const { user } = useAuth();
  const canScan =
    hasPermission(user?.permissions, 'admissions.scan') ||
    hasPermission(user?.permissions, 'ticketing.manage');

  const [mode, setMode] = useState<ScanMode>('validate');
  const [manualQr, setManualQr] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<ScanClassification | null>(null);
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastCameraScanRef = useRef<{ code: string | null; at: number }>({ code: null, at: 0 });
  const scanningBusyRef = useRef(false);

  const scanMutation = useMutation({
    mutationFn: async ({ qrCode, scanMode }: { qrCode: string; scanMode: ScanMode }) => {
      const path = scanMode === 'validate' ? '/ticketing/validate' : '/ticketing/inspect';
      let response: Response;
      try {
        response = await fetch(`${getApiUrl()}${path}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
          body: JSON.stringify({ qrCode }),
          cache: 'no-store',
        });
      } catch (err) {
        return {
          qrCode,
          classification: classifyScanOutcome({
            ok: false,
            status: 0,
            mode: scanMode,
            errorMessage: err instanceof Error ? err.message : 'Mrežna greška.',
          }),
        };
      }

      const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
      const errorMessage =
        payload && typeof payload.message === 'string'
          ? payload.message
          : !response.ok
            ? `Greška ${response.status}`
            : undefined;

      return {
        qrCode,
        classification: classifyScanOutcome({
          ok: response.ok,
          status: response.status,
          mode: scanMode,
          payload,
          errorMessage,
        }),
      };
    },
    onSuccess: ({ qrCode, classification }) => {
      setLastResult(classification);
      setHistory((prev) =>
        recordScanHistory(
          prev,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            qrCode,
            verdict: classification.verdict,
            headline: classification.headline,
            detail: classification.detail,
            scannedAt: new Date().toISOString(),
          },
          10,
        ),
      );
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(classification.verdict === 'VALID' ? 80 : [120, 60, 120]);
      }
    },
  });

  const submitQr = useCallback(
    (rawCode: string) => {
      const code = rawCode.trim();
      if (!code || !canScan || scanMutation.isPending) return;
      scanMutation.mutate({ qrCode: code, scanMode: mode });
    },
    [canScan, mode, scanMutation],
  );

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    const env = checkCameraEnvironment({
      isSecureContext: typeof window !== 'undefined' ? window.isSecureContext : false,
      hasMediaDevices:
        typeof navigator !== 'undefined' &&
        typeof navigator.mediaDevices?.getUserMedia === 'function',
    });
    if (!env.available) {
      setCameraError(env.reason);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      setCameraError(
        'Pristup kameri je odbijen ili kamera nije dostupna. Koristite ručni unos QR koda ispod.',
      );
      stopCamera();
    }
  }, [stopCamera]);

  useEffect(() => {
    if (!cameraActive || !videoRef.current || !streamRef.current) return;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    void video.play().catch(() => undefined);

    const BarcodeDetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
      }
    ).BarcodeDetector;
    const detector = BarcodeDetectorCtor ? new BarcodeDetectorCtor({ formats: ['qr_code'] }) : null;

    let cancelled = false;
    const scanFrame = async () => {
      if (cancelled) return;
      if (video.readyState >= 2 && !scanningBusyRef.current) {
        scanningBusyRef.current = true;
        try {
          let decoded: string | null = null;
          if (detector) {
            const found = await detector.detect(video).catch(() => []);
            decoded = found[0]?.rawValue ?? null;
          } else {
            const canvas = canvasRef.current;
            if (canvas && video.videoWidth > 0 && video.videoHeight > 0) {
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const qr = jsQR(imgData.data, imgData.width, imgData.height, {
                  inversionAttempts: 'dontInvert',
                });
                decoded = qr?.data ?? null;
              }
            }
          }

          if (decoded) {
            const now = Date.now();
            if (
              shouldAcceptCameraQr(
                lastCameraScanRef.current.code,
                lastCameraScanRef.current.at,
                decoded,
                now,
              )
            ) {
              lastCameraScanRef.current = { code: decoded, at: now };
              submitQr(decoded);
            }
          }
        } finally {
          scanningBusyRef.current = false;
        }
      }
      if (!cancelled) {
        rafRef.current = requestAnimationFrame(() => void scanFrame());
      }
    };

    rafRef.current = requestAnimationFrame(() => void scanFrame());
    return () => {
      cancelled = true;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [cameraActive, submitQr]);

  useEffect(() => stopCamera, [stopCamera]);

  const counters = summarizeScanCounters(history);

  if (!canScan) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">
          Vaša uloga nema pravo skeniranja ulaznica na ulazu.
        </p>
      </Card>
    );
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-text">Kontrola ulaza — QR Skener</h1>
          <p className="text-xs text-text-muted">
            Skenirajte QR kod kamerom ili unesite kod ručno ako kamera nije dostupna.
          </p>
        </div>
        <div className="flex gap-2" role="group" aria-label="Način rada skenera">
          <Button
            type="button"
            size="sm"
            className="min-h-12 px-4"
            variant={mode === 'validate' ? 'premium' : 'outline'}
            onClick={() => setMode('validate')}
          >
            Validiraj ulaz
          </Button>
          <Button
            type="button"
            size="sm"
            className="min-h-12 px-4"
            variant={mode === 'inspect' ? 'premium' : 'outline'}
            onClick={() => setMode('inspect')}
          >
            Samo pregledaj
          </Button>
        </div>
      </header>

      {/* High-contrast live verdict banner */}
      {lastResult ? (
        <section
          role="status"
          aria-live="assertive"
          className={`rounded-2xl border-2 p-5 shadow-lg ${
            lastResult.verdict === 'VALID'
              ? 'border-emerald-500 bg-emerald-600/15 text-emerald-100'
              : lastResult.verdict === 'ALREADY_USED'
                ? 'border-amber-500 bg-amber-600/15 text-amber-100'
                : 'border-danger bg-danger/20 text-text'
          }`}
        >
          <div className="flex items-start gap-3">
            {lastResult.verdict === 'VALID' ? (
              <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-400" aria-hidden="true" />
            ) : lastResult.verdict === 'ALREADY_USED' ? (
              <ShieldAlert className="h-8 w-8 shrink-0 text-amber-400" aria-hidden="true" />
            ) : lastResult.verdict === 'NETWORK_ERROR' ? (
              <WifiOff className="h-8 w-8 shrink-0 text-danger" aria-hidden="true" />
            ) : (
              <XCircle className="h-8 w-8 shrink-0 text-danger" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-display text-xl font-extrabold tracking-wide text-text">
                {lastResult.headline}
              </p>
              <p className="mt-1 text-sm text-text-muted">{lastResult.detail}</p>
            </div>
          </div>
        </section>
      ) : null}

      {/* Camera viewfinder */}
      <Card className="overflow-hidden p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <p className="text-sm font-semibold text-text">Kamera skener</p>
          {cameraActive ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="min-h-12 px-4"
              onClick={stopCamera}
            >
              <CameraOff className="h-4 w-4" aria-hidden="true" />
              Zaustavi kameru
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="premium"
              className="min-h-12 px-4"
              onClick={() => void startCamera()}
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              Pokreni kameru
            </Button>
          )}
        </div>

        {cameraError ? (
          <p role="alert" className="mb-3 rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs text-warning">
            {cameraError}
          </p>
        ) : null}

        {cameraActive ? (
          <div className="relative overflow-hidden rounded-xl bg-black">
            <video
              ref={videoRef}
              playsInline
              muted
              className="aspect-[4/3] w-full object-cover"
              aria-label="Prikaz kamere za skeniranje QR ulaznica"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <div className="h-48 w-48 rounded-2xl border-2 border-emerald-400/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
            </div>
            <canvas ref={canvasRef} className="hidden" />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] bg-surface-deep/60 py-10 text-center">
            <Camera className="h-8 w-8 text-text-muted" aria-hidden="true" />
            <p className="mt-2 text-sm text-text-muted">
              Pritisnite &ldquo;Pokreni kameru&rdquo; za skeniranje QR kodova ili unesite kod ručno ispod.
            </p>
          </div>
        )}
      </Card>

      {/* Fallback manual input */}
      <Card className="p-4">
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            submitQr(manualQr);
            setManualQr('');
          }}
        >
          <label className="flex items-center gap-2 text-sm font-semibold text-text">
            <Keyboard className="h-4 w-4 text-text-muted" aria-hidden="true" />
            Ručni unos QR koda (fallback)
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={manualQr}
              onChange={(event) => setManualQr(event.target.value)}
              placeholder="Unesite ili zalijepite QR kod ulaznice…"
              aria-label="Ručni unos QR koda"
              className="min-h-12 min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 text-sm text-text outline-none focus:ring-2 focus:ring-primary"
            />
            <Button
              type="submit"
              variant="premium"
              className="min-h-12 px-6"
              disabled={!manualQr.trim() || scanMutation.isPending}
            >
              {scanMutation.isPending
                ? 'Provjera…'
                : mode === 'validate'
                  ? 'Validiraj ulaz'
                  : 'Pregledaj'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Session counters */}
      <section aria-label="Brojač sesije" className="grid grid-cols-3 gap-3">
        <Card className="p-3 text-center">
          <p className="text-xs text-text-muted">Dozvoljeno</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-500">
            {counters.valid}
          </p>
        </Card>
        <Card className="p-3 text-center">
          <p className="text-xs text-text-muted">Odbijeno</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-danger">
            {counters.rejected}
          </p>
        </Card>
        <Card className="p-3 text-center">
          <p className="text-xs text-text-muted">Zadnjih skenova</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-text">
            {counters.total}
          </p>
        </Card>
      </section>

      {/* Last 10 scans */}
      <Card className="p-4">
        <h2 className="text-sm font-semibold text-text">Zadnjih 10 skeniranja</h2>
        {history.length === 0 ? (
          <p className="mt-2 text-xs text-text-muted">Još nema skeniranih ulaznica u ovoj sesiji.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--border-subtle)] text-sm">
            {history.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-medium text-text">{item.headline}</p>
                  <p className="truncate text-xs text-text-muted">
                    {item.detail} · <span className="font-mono">{item.qrCode.slice(0, 18)}</span>
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    item.verdict === 'VALID'
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : 'bg-danger/15 text-danger'
                  }`}
                >
                  {new Date(item.scannedAt).toLocaleTimeString('bs-BA', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
