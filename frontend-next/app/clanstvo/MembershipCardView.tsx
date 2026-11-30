'use client';

import { useState } from 'react';
import { QrCodeImage } from '../../components/public/QrCodeImage';
import { membershipStatusLabel, type MembershipRow } from '../../lib/membership-public';
import type { PublicLanguage } from '../../lib/public-language';

function formatExpiry(value?: string | null, language: PublicLanguage = 'bs'): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'bs-BA', { dateStyle: 'medium' }).format(d);
}

export function MembershipCardView({
  membership,
  fallbackName,
  language,
}: {
  membership: MembershipRow;
  fallbackName?: string;
  language: PublicLanguage;
}) {
  const [enlarged, setEnlarged] = useState(false);
  const card = membership.card;
  const fullName =
    [membership.user?.firstName, membership.user?.lastName].filter(Boolean).join(' ') ||
    fallbackName ||
    membership.user?.email ||
    (language === 'en' ? 'Club member' : 'Član kluba');

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 p-6 text-white shadow-2xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary-light">
              FK Gračanica · {language === 'en' ? 'Member Card' : 'Članska kartica'}
            </p>
            <h3 className="mt-2 font-display text-2xl font-bold">{fullName}</h3>
            <p className="mt-1 text-xs text-white/65">
              {membershipStatusLabel(membership.status, language)}
            </p>
          </div>
          <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300">
            {membership.status}
          </span>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-xs">
            <div>
              <dt className="uppercase tracking-wider text-white/75">
                {language === 'en' ? 'Card no.' : 'Broj kartice'}
              </dt>
              <dd className="mt-0.5 font-mono text-sm font-bold text-white">
                {card?.cardNumber ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="uppercase tracking-wider text-white/75">
                {language === 'en' ? 'Valid until' : 'Važi do'}
              </dt>
              <dd className="mt-0.5 font-mono text-sm font-semibold text-white">
                {formatExpiry(membership.endDate, language)}
              </dd>
            </div>
          </dl>

          {card?.qrCode && (
            <button
              type="button"
              onClick={() => setEnlarged((prev) => !prev)}
              className="group flex flex-col items-center gap-1 rounded-2xl bg-white/5 p-2 text-center transition hover:bg-white/10"
              aria-label={language === 'en' ? 'Toggle enlarged QR code' : 'Uvećaj ili smanji QR kod'}
            >
              <QrCodeImage
                value={card.qrCode}
                alt={`QR ${card.cardNumber}`}
                size={enlarged ? 220 : 120}
              />
              <span className="text-[10px] text-white/75">
                {enlarged
                  ? (language === 'en' ? 'Click to shrink' : 'Klik za smanjenje')
                  : (language === 'en' ? 'Click to enlarge' : 'Klik za uvećanje')}
              </span>
            </button>
          )}
        </div>
      </div>

      <p className="text-xs text-text-muted">
        {language === 'en'
          ? 'Show this QR code at the stadium entrance for member admission and benefits.'
          : 'Pokažite ovaj QR kod na ulazu stadiona za članske pogodnosti.'}
      </p>
    </div>
  );
}
