import type { PublicLanguage } from './public-language';

export const SHOP_PRODUCTS = [
  { id: 'dres-domaci', nameBs: 'Dres domaći 24/25', nameEn: 'Home shirt 24/25', price: '79 KM', priceKm: 79, tag: 'Hit' },
  { id: 'dres-gostujuci', nameBs: 'Dres gostujući', nameEn: 'Away shirt', price: '79 KM', priceKm: 79, tag: 'Novo' },
  { id: 'sal', nameBs: 'Šal FK Gračanica', nameEn: 'FK Gračanica scarf', price: '25 KM', priceKm: 25, tag: 'Top' },
  { id: 'kapa', nameBs: 'Kapa crno-crvena', nameEn: 'Black and red cap', price: '22 KM', priceKm: 22, tag: '' },
  { id: 'salica', nameBs: 'Šalica 330ml', nameEn: '330ml mug', price: '15 KM', priceKm: 15, tag: '' },
  { id: 'privjesak', nameBs: 'Privjesak grb', nameEn: 'Club crest keychain', price: '8 KM', priceKm: 8, tag: '' },
] as const;

export function getShopProductName(id: string, language: PublicLanguage, fallback: string): string {
  const product = SHOP_PRODUCTS.find((item) => item.id === id);
  return product ? (language === 'en' ? product.nameEn : product.nameBs) : fallback;
}
