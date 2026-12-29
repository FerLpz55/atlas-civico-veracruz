/**
 * Cliente para la API pública del ORFIS (SIMVER / COMVER).
 * Base: https://sistemas.orfis.gob.mx/SIMVERP/api/  (CORS abierto: Access-Control-Allow-Origin: *)
 *
 * Endpoints públicos (tomados del portal oficial de consulta ciudadana):
 *   GET EjercicioFiscal/Lista                  -> ejercicios fiscales
 *   GET Municipios/ObtenerTiposEntes           -> 1 Municipal, 2 Paramunicipal
 *   GET Municipios/ObtenerMunicipios?t=1       -> entes con Id SIMVER y coordenadas
 *   GET Obras/ObtenerObras?m={ente}&e={ej}     -> obras y acciones registradas
 *   GET Obras/PGI?m={ente}&e={ej}              -> inversión por programa
 *   GET Obras/Total?m={ente}&e={ej}            -> número de registros
 *   GET Municipios/GetPGI?m={ente}&e={ej}      -> Programa General de Inversión
 *   GET Municipios/GetCierres?m={ente}&e={ej}  -> cierres de ejercicio
 */

export const ORFIS_API = 'https://sistemas.orfis.gob.mx/SIMVERP/api/';
export const ORFIS_PORTAL = 'https://sistemas.orfis.gob.mx/SIMVERP/Home/Municipios';

export interface OrfisEjercicio {
  Id: number;
  Ds: string;
}

export interface OrfisEnte {
  Id: number;
  Ds: string;
  Lat: number;
  Lng: number;
  Z: number;
  NumeroSIMVER: number;
  Agem: string;
}

export interface OrfisObra {
  Id: number;
  ProgramaId: number;
  Programa: string;
  Numero: string;
  Descripcion: string;
  LocalidadId: number;
  ClaveLocalidad: string;
  MunicipioId: number;
  Localidad: string;
  Lat: number;
  Lng: number;
  Fondo: string;
  LatLocalidad: number;
  LngLocalidad: number;
  EsObra: boolean;
  Activo: boolean;
  MontoTotal: number;
  NombreMunicipio: string;
}

export interface OrfisObraPhoto {
  url: string;
  caption: string;
  month: string;
}

export interface OrfisObraDetail {
  photos: OrfisPhotoOrEmpty[];
}

type OrfisPhotoOrEmpty = OrfisPhoto;
export type OrfisPhoto = OrfisObraPhoto;

export interface OrfisPgiTecho {
  id: number;
  fondo: string;
  techoFinanciero: number;
  montoAprobado: number;
  montoDisponible: number;
  clave: string;
}

export const ORFIS_OBRA_URL = (id: number) =>
  `https://sistemas.orfis.gob.mx/SIMVERP/Obra/Detalles/${id}`;
export interface OrfisPrograma {
  ProgramaId: number;
  Descripcion: string;
  Total: number;
}

/** 12 ejercicios fiscales históricos verificados en vivo en SIMVERP (2015–2026). */
export const ORFIS_EJERCICIOS_HISTORICOS: OrfisEjercicio[] = [
  { Id: 14, Ds: '2026' },
  { Id: 13, Ds: '2025' },
  { Id: 12, Ds: '2024' },
  { Id: 11, Ds: '2023' },
  { Id: 10, Ds: '2022' },
  { Id: 9, Ds: '2021' },
  { Id: 8, Ds: '2020' },
  { Id: 7, Ds: '2019' },
  { Id: 6, Ds: '2018' },
  { Id: 5, Ds: '2017' },
  { Id: 4, Ds: '2016' },
  { Id: 3, Ds: '2015' },
];

import veracruzMunis from '../data/veracruzMunis.json';

/** Ids SIMVER verificados de los 212 municipios de Veracruz (ObtenerMunicipios?t=1). */
export const ORFIS_ENTE_IDS: Record<string, number> = Object.fromEntries(
  (veracruzMunis as Array<{ id: string; orfisId: number }>)
    .filter((m) => m.orfisId > 0)
    .map((m) => [m.id, m.orfisId])
);

const cache = new Map<string, Promise<unknown>>();

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  if (!cache.has(path)) {
    const p = fetch(ORFIS_API + path, { signal, headers: { Accept: 'application/json' } }).then(
      (r) => {
        if (!r.ok) throw new Error(`ORFIS ${r.status}: ${path}`);
        return r.json();
      }
    );
    p.catch(() => cache.delete(path));
    cache.set(path, p);
  }
  return cache.get(path) as Promise<T>;
}

let staticPhotosPromise: Promise<Record<string, OrfisObraPhoto[]>> | null = null;
function loadStaticPhotosSnapshot(): Promise<Record<string, OrfisObraPhoto[]>> {
  if (!staticPhotosPromise) {
    staticPhotosPromise = fetch('/data/orfis-photos.json')
      .then((r) => {
        const ct = r.headers.get('content-type') ?? '';
        return r.ok && ct.includes('application/json') ? r.json() : {};
      })
      .catch(() => ({}));
  }
  return staticPhotosPromise;
}

export const orfis = {
  ejercicios: () => get<OrfisEjercicio[]>('EjercicioFiscal/Lista'),
  entes: (tipo = 1) => get<OrfisEnte[]>(`Municipios/ObtenerMunicipios?t=${tipo}`),
  obras: (enteId: number, ejercicioId: number) =>
    get<OrfisObra[]>(`Obras/ObtenerObras?m=${enteId}&e=${ejercicioId}`),
  programas: (enteId: number, ejercicioId: number) =>
    get<OrfisPrograma[]>(`Obras/PGI?m=${enteId}&e=${ejercicioId}`),
  pgiTechos: (enteId: number, ejercicioId: number) =>
    get<OrfisPgiTecho[]>(`Municipios/GetPGI?m=${enteId}&e=${ejercicioId}`),
  total: (enteId: number, ejercicioId: number) =>
    get<number>(`Obras/Total?m=${enteId}&e=${ejercicioId}`),
  detalleObra: async (obraId: number): Promise<OrfisObraDetail> => {
    const key = `detail:${obraId}`;
    if (!cache.has(key)) {
      const isProd = Boolean(
        (import.meta as unknown as { env?: { PROD?: boolean } }).env?.PROD
      );
      if (isProd) {
        const p = loadStaticPhotosSnapshot().then((snapshot) => ({
          photos: snapshot[String(obraId)] ?? [],
        }));
        cache.set(key, p);
        return p;
      }
      const p = fetch(`/api/orfis-obra?id=${obraId}`)
        .then(async (r) => {
          const ct = r.headers.get('content-type') ?? '';
          if (r.ok && ct.includes('application/json')) {
            return (await r.json()) as OrfisObraDetail;
          }
          // Static hosting fallback (AWS Amplify Gen 3): read pre-indexed ORFIS photo URLs
          const snapshot = await loadStaticPhotosSnapshot();
          return { photos: snapshot[String(obraId)] ?? [] };
        })
        .catch(async () => {
          const snapshot = await loadStaticPhotosSnapshot();
          return { photos: snapshot[String(obraId)] ?? [] };
        });
      cache.set(key, p);
    }
    return cache.get(key) as Promise<OrfisObraDetail>;
  },
};

export interface OrfisResumen {
  ejercicio: OrfisEjercicio;
  obras: OrfisObra[];
  registros: number;
  obrasFisicas: number;
  conGps: number;
  montoTotal: number;
  porFondo: Array<{ fondo: string; monto: number; n: number }>;
  porPrograma: Array<{ programa: string; monto: number; n: number }>;
}

export function resumir(ejercicio: OrfisEjercicio, obras: OrfisObra[]): OrfisResumen {
  const activas = obras.filter((o) => o.Activo);
  const fondo = new Map<string, { monto: number; n: number }>();
  const prog = new Map<string, { monto: number; n: number }>();
  for (const o of activas) {
    const f = fondo.get(o.Fondo || 'Sin fondo') ?? { monto: 0, n: 0 };
    f.monto += o.MontoTotal || 0;
    f.n++;
    fondo.set(o.Fondo || 'Sin fondo', f);
    const p = prog.get(o.Programa) ?? { monto: 0, n: 0 };
    p.monto += o.MontoTotal || 0;
    p.n++;
    prog.set(o.Programa, p);
  }
  return {
    ejercicio,
    obras: activas.sort((a, b) => b.MontoTotal - a.MontoTotal),
    registros: activas.length,
    obrasFisicas: activas.filter((o) => o.EsObra).length,
    conGps: activas.filter((o) => o.Lat && o.Lng).length,
    montoTotal: activas.reduce((s, o) => s + (o.MontoTotal || 0), 0),
    porFondo: [...fondo].map(([k, v]) => ({ fondo: k, ...v })).sort((a, b) => b.monto - a.monto),
    porPrograma: [...prog]
      .map(([k, v]) => ({ programa: k, ...v }))
      .sort((a, b) => b.monto - a.monto),
  };
}

/** Coordenada de la obra: GPS exacto si existe; si no, centro de la localidad. */
export function obraLngLat(o: OrfisObra): [number, number] | null {
  if (o.Lat && o.Lng) return [o.Lng, o.Lat];
  if (o.LatLocalidad && o.LngLocalidad) return [o.LngLocalidad, o.LatLocalidad];
  return null;
}
