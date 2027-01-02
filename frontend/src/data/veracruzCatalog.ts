import type { MappedZone, MunicipalityRecord, StateCatalog } from './types';

export * from './types';
export { SOURCES_CATALOG } from './sources';
export { EMERGENCY_CONTACTS } from './emergency';

export const STATE_SUMMARY_COPY = {
  name: 'Atlas Cívico Veracruz',
  subtitle: '2015–2026 · 212 municipios · Datos abiertos ORFIS e INEGI',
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

export interface StaticZonesPayload {
  telefericoLine?: Array<[number, number]>;
  zones?: MappedZone[];
}

/** Pure assembly of the immutable catalog; population total is derived, never hardcoded. */
export function buildStateCatalog(
  rows: VeracruzMuniRow[],
  zonesPayload: StaticZonesPayload
): StateCatalog {
  const municipalities = Object.freeze(buildMunicipalitiesCatalog(rows));
  const zones = Object.freeze([...(zonesPayload.zones ?? [])]);
  return Object.freeze({
    municipalities,
    byId: new Map(municipalities.map((m) => [m.id, m])),
    zones,
    zonesById: new Map(zones.map((z) => [z.id, z])),
    telefericoLine: Object.freeze([...(zonesPayload.telefericoLine ?? [])]),
    totalPopulation: municipalities.reduce((sum, m) => sum + m.population2020, 0),
  });
}

// Slug <-> ORFIS id index consumed by the audit provider, whose contract is synchronous.
const orfisIdBySlug = new Map<string, number>();
const slugByOrfisId = new Map<number, string>();
const catalogPromises = new Map<string, Promise<StateCatalog>>();

export function getOrfisEntityId(slug: string): number | null {
  return orfisIdBySlug.get(slug) ?? null;
}

export function getMunicipalitySlugByOrfisId(orfisId: number): string | null {
  return slugByOrfisId.get(orfisId) ?? null;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Error ${res.status} al cargar ${url}`);
  return (await res.json()) as T;
}

/** Downloads munis.json + zones-2026.json once per state; a failed load can be retried. */
export function loadStateCatalog(stateCode = '30'): Promise<StateCatalog> {
  const cached = catalogPromises.get(stateCode);
  if (cached) return cached;
  const base = `/data/states/${stateCode}`;
  const promise = Promise.all([
    fetchJson<VeracruzMuniRow[]>(`${base}/munis.json`),
    fetchJson<StaticZonesPayload>(`${base}/zones-2026.json`),
  ])
    .then(([rows, zonesPayload]) => {
      orfisIdBySlug.clear();
      slugByOrfisId.clear();
      for (const row of rows) {
        if (row.orfisId > 0) {
          orfisIdBySlug.set(row.id, row.orfisId);
          slugByOrfisId.set(row.orfisId, row.id);
        }
      }
      return buildStateCatalog(rows, zonesPayload);
    })
    .catch((err) => {
      catalogPromises.delete(stateCode);
      throw err;
    });
  catalogPromises.set(stateCode, promise);
  return promise;
}
