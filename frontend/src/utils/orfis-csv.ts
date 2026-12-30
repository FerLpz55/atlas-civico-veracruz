import type { OrfisObra } from '../domain/types';

const CSV_FORMULA_PREFIX_RE = /^[\s]*[=+\-@\t\r]/;

/** Normaliza una cadena para comparación: elimina tildes y acentos (NFD), pasa a minúsculas y trim. */
function normalizeField(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Indica si una obra ORFIS coincide con la consulta normalizada en Descripcion, Programa, Fondo o Localidad. */
export function matchesOrfisQuery(obra: OrfisObra, query: string): boolean {
  if (!query) return true;
  const q = normalizeField(query);
  return (
    normalizeField(obra.Descripcion).includes(q) ||
    normalizeField(obra.Programa).includes(q) ||
    normalizeField(obra.Fondo).includes(q) ||
    normalizeField(obra.Localidad).includes(q)
  );
}

/** Filtra obras ORFIS por consulta normalizada. No muta el array de entrada. Consulta vacía devuelve todas. */
export function filterOrfisObras(obras: readonly OrfisObra[], query: string): OrfisObra[] {
  const q = normalizeField(query);
  if (!q) return [...obras];
  return obras.filter((o) => matchesOrfisQuery(o, q));
}

/** Neutraliza fórmulas de hoja de cálculo (=, +, -, @, tab, CR) y escapa comillas dobles para CSV. */
export function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = CSV_FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Construye el contenido CSV de obras ORFIS con cabecera de 11 columnas, BOM y sanitización de celdas. */
export function buildOrfisCsv(
  obras: readonly OrfisObra[],
  _ejercicioLabel: string,
  getWorkUrl: (id: number) => string
): string {
  const header = ['Numero', 'Fondo', 'Programa', 'Localidad', 'Tipo', 'MontoTotal', 'Lat', 'Lng', 'Descripcion', 'FichaORFIS'];

  const rows = [header, ...obras.map((o) => [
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
  ])];

  return rows.map((r) => r.map(sanitizeCsvCell).join(',')).join('\n');
}

/** Devuelve el archivo CSV completo con BOM al inicio, listo para escribir como blob. */
export function buildOrfisCsvWithBom(
  obras: readonly OrfisObra[],
  ejercicioLabel: string,
  getWorkUrl: (id: number) => string
): string {
  return '\uFEFF' + buildOrfisCsv(obras, ejercicioLabel, getWorkUrl);
}
