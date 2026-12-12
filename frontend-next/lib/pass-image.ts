export async function urlToDataUrl(url: string): Promise<string | undefined> {
  try {
    const res = await fetch(url, { mode: 'cors', credentials: 'same-origin' });
    if (!res.ok) return undefined;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => resolve(undefined);
      reader.readAsDataURL(blob);
    });
  } catch {
    return undefined;
  }
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Atributska vrijednost (npr. `src`, `url('…')`): osim HTML znakova escapeuje i
 * apostrof, jer se putanja koristi unutar jednostruko navedenog `url()`.
 * Spremljene putanje se ne mijenjaju — escapeovanje vrijedi samo za generisani dokument.
 */
export function escapeAttribute(s: string): string {
  return escapeHtml(s).replace(/'/g, '&#39;');
}
