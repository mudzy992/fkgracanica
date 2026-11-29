'use client';

import { useCart } from '@/lib/cart';
import { usePublicLanguage } from '@/components/public/PublicLanguageProvider';

export function AddToCart({ id, nameBs, nameEn, priceKm }: { id: string; nameBs: string; nameEn: string; priceKm: number }) {
  const { add } = useCart();
  const { language } = usePublicLanguage();
  return (
    <button
      type="button"
      onClick={() => add({ id, name: language === 'en' ? nameEn : nameBs, priceKm })}
      className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary text-sm font-semibold text-white hover:bg-primary/90"
    >
      {language === 'en' ? 'Add to cart' : 'Dodaj u korpu'}
    </button>
  );
}
