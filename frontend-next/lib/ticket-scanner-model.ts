export type ScanMode = 'validate' | 'inspect';

export type ScanVerdict = 'VALID' | 'ALREADY_USED' | 'INVALID' | 'NETWORK_ERROR';

export type ScanClassification = {
  verdict: ScanVerdict;
  headline: string;
  detail: string;
  holderName?: string;
  kindLabel?: string;
};

export type ScanHistoryItem = {
  id: string;
  qrCode: string;
  verdict: ScanVerdict;
  headline: string;
  detail: string;
  scannedAt: string;
};

const KIND_LABELS: Record<string, string> = {
  ticket: 'Ulaznica',
  season_pass: 'Sezonska karta',
  membership: 'Članska kartica',
};

export function classifyScanOutcome(input: {
  ok: boolean;
  status: number;
  mode: ScanMode;
  payload?: Record<string, unknown> | null;
  errorMessage?: string;
}): ScanClassification {
  if (input.ok && input.payload) {
    const kind = typeof input.payload.kind === 'string' ? input.payload.kind : '';
    const kindLabel = KIND_LABELS[kind] ?? 'Propusnica';
    const holderName =
      typeof input.payload.name === 'string' && input.payload.name.trim()
        ? input.payload.name.trim()
        : undefined;
    const category =
      typeof input.payload.category === 'string' && input.payload.category.trim()
        ? input.payload.category.trim()
        : undefined;
    const status = typeof input.payload.status === 'string' ? input.payload.status : '';

    const detailParts = [kindLabel, category, holderName, status ? `(${status})` : ''].filter(Boolean);
    return {
      verdict: 'VALID',
      headline: input.mode === 'validate' ? 'DOZVOLJEN ULAZ' : 'VAŽEĆA PROPUSNICA (PREGLED)',
      detail: detailParts.join(' · ') || 'Validacija uspješna.',
      holderName,
      kindLabel,
    };
  }

  if (input.status === 0 || input.status >= 500) {
    return {
      verdict: 'NETWORK_ERROR',
      headline: 'MREŽNA GREŠKA',
      detail: input.errorMessage || 'Veza sa serverom nije uspjela. Pokušajte ponovo.',
    };
  }

  const msg = (input.errorMessage ?? '').trim();
  const lower = msg.toLowerCase();
  if (
    input.status === 400 &&
    (lower.includes('iskoriš') ||
      lower.includes('iskoris') ||
      lower.includes('used') ||
      lower.includes('već') ||
      lower.includes('vec') ||
      lower.includes('skeniran'))
  ) {
    return {
      verdict: 'ALREADY_USED',
      headline: 'VEĆ ISKORIŠTENA ULAZNICA',
      detail: msg || 'Ova ulaznica je već prethodno skenirana na ulazu.',
    };
  }

  return {
    verdict: 'INVALID',
    headline: 'ODBIJEN ULAZ',
    detail: msg || 'QR kod nije validan za ovu utakmicu.',
  };
}

export function recordScanHistory(
  history: readonly ScanHistoryItem[],
  entry: ScanHistoryItem,
  maxItems = 10,
): ScanHistoryItem[] {
  return [entry, ...history].slice(0, maxItems);
}

export function summarizeScanCounters(history: readonly ScanHistoryItem[]) {
  let valid = 0;
  let rejected = 0;
  for (const item of history) {
    if (item.verdict === 'VALID') valid += 1;
    else rejected += 1;
  }
  return { total: history.length, valid, rejected };
}

export function shouldAcceptCameraQr(
  lastCode: string | null,
  lastAtMs: number,
  nextCode: string,
  nowMs: number,
  cooldownMs = 2500,
): boolean {
  const trimmed = nextCode.trim();
  if (!trimmed) return false;
  if (lastCode === trimmed && nowMs - lastAtMs < cooldownMs) {
    return false;
  }
  return true;
}

export function checkCameraEnvironment(env: {
  isSecureContext: boolean;
  hasMediaDevices: boolean;
}): { available: true } | { available: false; reason: string } {
  if (!env.isSecureContext) {
    return {
      available: false,
      reason:
        'Kamera za skeniranje QR koda zahtijeva sigurnu HTTPS vezu. Koristite ručni unos koda ispod.',
    };
  }
  if (!env.hasMediaDevices) {
    return {
      available: false,
      reason:
        'Ovaj preglednik ili uređaj ne podržava pristup kameri. Koristite ručni unos koda ispod.',
    };
  }
  return { available: true };
}
