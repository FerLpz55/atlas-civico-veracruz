import type { MunicipalityRecord } from '../data/types';

export type SearchableMunicipality = Pick<
  MunicipalityRecord,
  'name' | 'officialName' | 'inegiCode'
>;

/** Normaliza una consulta de búsqueda: elimina tildes y acentos (NFD), pasa a minúsculas y trim. */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    // biome-ignore lint/suspicious/noMisleadingCharacterClass: explicit \u escapes for the Combining Diacritical Marks block, stripped after NFD.
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Indica si un municipio coincide con la consulta normalizada por nombre, nombre oficial o clave INEGI (exacta). */
export function matchesMunicipalityQuery(
  muni: SearchableMunicipality,
  query: string
): boolean {
  const q = normalizeSearchText(query);
  if (!q) return false;
  return (
    normalizeSearchText(muni.name).includes(q) ||
    normalizeSearchText(muni.officialName).includes(q) ||
    muni.inegiCode === q
  );
}

/** Filtra municipios por consulta normalizada. No muta el array de entrada. Consulta vacía devuelve []. */
export function filterMunicipalities<T extends SearchableMunicipality>(
  municipios: readonly T[],
  query?: string
): T[] {
  const q = normalizeSearchText(query ?? '');
  if (!q) return [];
  return municipios.filter((m) => matchesMunicipalityQuery(m, q));
}
