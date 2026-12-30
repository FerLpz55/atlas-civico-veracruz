import type { MunicipalityRecord } from '../data/types';

/** Normaliza una consulta de búsqueda: elimina tildes y acentos (NFD), pasa a minúsculas y trim. */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Indica si un municipio coincide con la consulta normalizada por nombre, nombre oficial o clave INEGI (exacta). */
export function matchesMunicipalityQuery(muni: MunicipalityRecord, query: string): boolean {
  if (!query) return false;
  const q = normalizeSearchText(query);
  return (
    normalizeSearchText(muni.name).includes(q) ||
    normalizeSearchText(muni.officialName).includes(q) ||
    muni.inegiCode === q
  );
}

/** Filtra municipios por consulta normalizada. No muta el array de entrada. Consulta vacía devuelve []. */
export function filterMunicipalities(
  municipios: readonly MunicipalityRecord[],
  query?: string
): MunicipalityRecord[] {
  const q = normalizeSearchText(query ?? '');
  if (!q) return [];
  return municipios.filter((m) => matchesMunicipalityQuery(m, q));
}
