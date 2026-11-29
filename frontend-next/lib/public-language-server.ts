import { cookies } from 'next/headers';
import { normalizePublicLanguage, PUBLIC_LANGUAGE_KEY } from './public-language';

/** Server-visible mirror of the existing fk_lang browser preference. */
export async function getRequestPublicLanguage() {
  const cookieStore = await cookies();
  return normalizePublicLanguage(cookieStore.get(PUBLIC_LANGUAGE_KEY)?.value);
}
