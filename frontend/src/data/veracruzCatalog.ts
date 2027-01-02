import type { MunicipalityRecord } from './types';

export * from './types';
export { SOURCES_CATALOG } from './sources';
export { EMERGENCY_CONTACTS } from './emergency';
export { MAPPED_ZONES_2026 } from './zones2026';

export const REGION_BOUNDS = {
  center: [-96.45, 19.6] as [number, number],
  initialZoom: 6.2,
  initialPitch: 0,
  initialBearing: 0,
  minZoom: 5.2,
  maxZoom: 17.8,
  maxBounds: [
    [-101.5, 15.8],
    [-91.5, 23.4],
  ] as [[number, number], [number, number]],
};

export const CORRIDOR_SUMMARY = {
  name: 'Atlas Cívico Veracruz',
  subtitle: '2015–2026 · 212 municipios · Datos abiertos ORFIS e INEGI',
  corridorPop: 8062579,
  metroPop: 8062579,
  metroCount: 212,
  corridorAreaKm2: 71820.0,
  vacbRegionalMxnMillions: 49000,
  overview:
    'Mapa interactivo de consulta pública para los 212 municipios de Veracruz. Reúne límites oficiales del INEGI, obras y presupuestos del ORFIS (2015–2026), inversión por habitante y radar de lluvia en vivo.',
};

export interface VeracruzMuniRow {
  id: string;
  inegiCode: string;
  orfisId: number;
  name: string;
  officialName: string;
  tier: 'core' | 'extended';
  region: string;
  lat: number;
  lng: number;
  population2020: number;
  housing2020: number;
}

/**
 * Builds the catalog strictly from munis.json (INEGI 2020 + ORFIS ids). Fields without an
 * official per-municipality source (budget, altitude, area) are intentionally absent.
 */
export function buildMunicipalitiesCatalog(rows: VeracruzMuniRow[]): MunicipalityRecord[] {
  return rows.map((row) => ({
    id: row.id,
    inegiCode: row.inegiCode,
    name: row.name,
    officialName: row.officialName,
    wikiTitle: row.name.replace(/\s+/g, '_'),
    tier: row.tier,
    subregion: row.region,
    lng: row.lng,
    lat: row.lat,
    population2020: row.population2020,
    executiveOverview: `Municipio de la región ${row.region} en Veracruz con ${row.population2020.toLocaleString('es-MX')} habitantes (Censo INEGI 2020). Consulta sus obras, fondos e histórico 2015–2026 en vivo desde el ORFIS (SIMVERP).`,
    sourceIds: ['orfis_simver', 'inegi_censo', 'coneval_orfis'],
  }));
}

/** Catálogo activo de municipios (se completa con los 212 al resolver loadVeracruzCatalog). */
export const MUNICIPALITIES: MunicipalityRecord[] = [];

const orfisIdBySlug = new Map<string, number>();
const slugByOrfisId = new Map<number, string>();
let catalogPromise: Promise<MunicipalityRecord[]> | null = null;

export function getOrfisEntityId(slug: string): number | null {
  return orfisIdBySlug.get(slug) ?? null;
}

export function getMunicipalitySlugByOrfisId(orfisId: number): string | null {
  return slugByOrfisId.get(orfisId) ?? null;
}

/** Descarga /data/states/{code}/munis.json una sola vez y puebla catálogo + índice ORFIS. */
export function loadVeracruzCatalog(stateCode = '30'): Promise<MunicipalityRecord[]> {
  if (catalogPromise) return catalogPromise;
  catalogPromise = fetch(`/data/states/${stateCode}/munis.json`)
    .then((res) => {
      if (!res.ok) throw new Error(`Error ${res.status} al cargar munis.json (${stateCode})`);
      return res.json() as Promise<VeracruzMuniRow[]>;
    })
    .then((rows) => {
      orfisIdBySlug.clear();
      slugByOrfisId.clear();
      for (const row of rows) {
        if (row.orfisId > 0) {
          orfisIdBySlug.set(row.id, row.orfisId);
          slugByOrfisId.set(row.orfisId, row.id);
        }
      }
      const full = buildMunicipalitiesCatalog(rows);
      MUNICIPALITIES.splice(0, MUNICIPALITIES.length, ...full);
      return MUNICIPALITIES;
    })
    .catch((err) => {
      catalogPromise = null;
      throw err;
    });
  return catalogPromise;
}
