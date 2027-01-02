import type { OrfisObra } from '../domain/types';
import { normalizeSearchText } from './search';
import { sanitizeCsvCell } from './security';

/** Indica si una obra ORFIS coincide con la consulta normalizada en Descripcion, Programa, Fondo o Localidad. */
export function matchesOrfisQuery(obra: OrfisObra, query: string): boolean {
  const q = normalizeSearchText(query);
  if (!q) return true;
  return (
    normalizeSearchText(obra.Descripcion).includes(q) ||
    normalizeSearchText(obra.Programa).includes(q) ||
    normalizeSearchText(obra.Fondo).includes(q) ||
    normalizeSearchText(obra.Localidad).includes(q)
  );
}

/** Filtra obras ORFIS por consulta normalizada. No muta el array de entrada. Consulta vacía devuelve todas. */
export function filterOrfisObras(obras: readonly OrfisObra[], query: string): OrfisObra[] {
  const q = normalizeSearchText(query);
  if (!q) return [...obras];
  return obras.filter((o) => matchesOrfisQuery(o, q));
}

/** Construye el contenido CSV de obras ORFIS con cabecera de 10 columnas y sanitización de celdas. */
export function buildOrfisCsv(
  obras: readonly OrfisObra[],
  getWorkUrl: (id: number) => string
): string {
  const header = [
    'Numero',
    'Fondo',
    'Programa',
    'Localidad',
    'Tipo',
    'MontoTotal',
    'Lat',
    'Lng',
    'Descripcion',
    'FichaORFIS',
  ];

  const rows = [
    header,
    ...obras.map((o) => [
      o.Numero,
      o.Fondo,
      o.Programa,
      o.Localidad,
      o.EsObra ? 'Obra fisica' : 'Accion/Servicio',
      o.MontoTotal,
      o.Lat ? o.Lat : '',
      o.Lng ? o.Lng : '',
      o.Descripcion,
      getWorkUrl(o.Id),
    ]),
  ];

  return rows.map((r) => r.map(sanitizeCsvCell).join(',')).join('\n');
}

/** Devuelve el archivo CSV completo con BOM al inicio, listo para escribir como blob. */
export function buildOrfisCsvWithBom(
  obras: readonly OrfisObra[],
  getWorkUrl: (id: number) => string
): string {
  return `\uFEFF${buildOrfisCsv(obras, getWorkUrl)}`;
}
