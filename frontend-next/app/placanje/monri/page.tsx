import { publicMetadata } from '@/lib/public-metadata';
import { MonriBridgeClient } from './MonriBridgeClient';

export const dynamic = 'force-dynamic';
export async function generateMetadata() {
  return publicMetadata({ bs: 'Sigurno plaćanje', en: 'Secure payment' }, null, { robots: { index: false, follow: false } });
}

export default async function MonriPaymentBridge({
  searchParams,
}: {
  searchParams: Promise<{ sid?: string }>;
}) {
  const { sid = '' } = await searchParams;
  return (
    <main className="mx-auto grid min-h-[60dvh] max-w-3xl place-items-center px-4 py-12 sm:px-6">
      <MonriBridgeClient sessionId={sid} />
    </main>
  );
}
