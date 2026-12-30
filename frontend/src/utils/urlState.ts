import { parsePositiveIntParam } from './security';

export interface UrlEjercicioLike {
  Id: number;
  Ds: string;
}

export interface InitialUrlState {
  municipalityId: string | null;
  ejercicioId: number;
  pendingObraId: number | null;
  needsNormalization: boolean;
}

export const DEFAULT_EJERCICIO_ID = 14;
export const DEFAULT_YEAR_LABEL = '2026';

export function parseInitialUrlState(
  search: string,
  pathname: string,
  validMuniIds: ReadonlySet<string>,
  ejercicios: readonly UrlEjercicioLike[]
): InitialUrlState {
  const params = new URLSearchParams(search);
  let needsNormalization = pathname !== '/';

  const rawM = params.get('m');
  const municipalityId = rawM && validMuniIds.has(rawM) ? rawM : null;
  if (rawM !== null && !municipalityId) needsNormalization = true;

  const rawY = params.get('y');
  let ejercicioId = DEFAULT_EJERCICIO_ID;
  if (rawY !== null) {
    const match = ejercicios.find((e) => e.Ds === rawY);
    if (match) {
      ejercicioId = match.Id;
      if (match.Ds === DEFAULT_YEAR_LABEL) needsNormalization = true;
    } else {
      needsNormalization = true;
    }
  }

  const rawObra = params.get('obra');
  const pendingObraId = parsePositiveIntParam(rawObra);
  if (rawObra !== null && pendingObraId === null) needsNormalization = true;

  return { municipalityId, ejercicioId, pendingObraId, needsNormalization };
}

export function buildCanonicalUrl(
  currentHref: string,
  state: { municipalityId: string | null; yearLabel?: string; obraId: number | null }
): string {
  const url = new URL(currentHref);
  url.pathname = '/';
  if (state.municipalityId) url.searchParams.set('m', state.municipalityId);
  else url.searchParams.delete('m');

  if (state.yearLabel && state.yearLabel !== DEFAULT_YEAR_LABEL) {
    url.searchParams.set('y', state.yearLabel);
  } else {
    url.searchParams.delete('y');
  }

  if (state.obraId !== null) url.searchParams.set('obra', String(state.obraId));
  else url.searchParams.delete('obra');

  return url.toString();
}
